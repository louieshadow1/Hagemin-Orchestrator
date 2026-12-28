WITH
ver AS (
    SELECT team, sid, lo, hi, weight, gone,
           ROW_NUMBER() OVER (
               PARTITION BY team COLLATE BINARY, sid COLLATE BINARY
               ORDER BY rev DESC, rid DESC
           ) AS rn
    FROM spans
),
valid AS (
    SELECT team, sid, lo, hi, weight
    FROM ver
    WHERE rn = 1 AND gone = 0 AND hi > lo
),
pts AS (
    SELECT team, lo AS t FROM valid
    UNION
    SELECT team, hi AS t FROM valid
),
cells AS (
    SELECT team, t, LEAD(t) OVER (PARTITION BY team ORDER BY t) AS u
    FROM pts
),
cand AS (
    SELECT c.team, v.sid, c.t, c.u,
           ROW_NUMBER() OVER (
               PARTITION BY c.team, c.t
               ORDER BY v.weight DESC, v.sid COLLATE BINARY
           ) AS rn
    FROM cells AS c
    JOIN valid AS v ON v.team = c.team AND v.lo <= c.t AND c.t < v.hi
    WHERE c.u IS NOT NULL
),
prev AS (
    SELECT team, sid, t, u,
           LAG(u) OVER (PARTITION BY team, sid ORDER BY t) AS prev_u
    FROM cand
    WHERE rn = 1
),
grp AS (
    SELECT team, sid, t, u,
           SUM(CASE WHEN prev_u = t THEN 0 ELSE 1 END) OVER (
               PARTITION BY team, sid ORDER BY t
               ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
           ) AS run_id
    FROM prev
),
run_parts AS (
    SELECT team, sid,
           MAX(u) / 1000000000 - MIN(t) / 1000000000 AS q,
           MAX(u) % 1000000000 - MIN(t) % 1000000000 + 2000000000 AS r
    FROM grp
    GROUP BY team, sid, run_id
),
runs AS (
    SELECT team, sid,
           q + r / 1000000000 - 2 AS len_hi,
           r % 1000000000 AS len_lo
    FROM run_parts
),
ranked_runs AS (
    SELECT team, sid, len_hi, len_lo,
           ROW_NUMBER() OVER (
               PARTITION BY team, sid ORDER BY len_hi DESC, len_lo DESC
           ) AS rn
    FROM runs
),
totals AS (
    SELECT team, sid,
           SUM(len_hi) + SUM(len_lo) / 1000000000 AS total_hi,
           SUM(len_lo) % 1000000000 AS total_lo,
           COUNT(*) AS run_count,
           MAX(CASE WHEN rn = 1 THEN len_hi END) AS max_hi,
           MAX(CASE WHEN rn = 1 THEN len_lo END) AS max_lo
    FROM ranked_runs
    GROUP BY team, sid
)
SELECT team, sid,
       CASE
           WHEN total_hi < 9223372036
                OR (total_hi = 9223372036 AND total_lo <= 854775807)
           THEN total_hi * 1000000000 + total_lo
           ELSE printf('%lld%09lld', total_hi, total_lo)
       END AS total_duration,
       run_count,
       CASE
           WHEN max_hi < 9223372036
                OR (max_hi = 9223372036 AND max_lo <= 854775807)
           THEN max_hi * 1000000000 + max_lo
           ELSE printf('%lld%09lld', max_hi, max_lo)
       END AS longest_duration
FROM totals
ORDER BY team COLLATE BINARY, sid COLLATE BINARY;