WITH RECURSIVE
opt(discount) AS (
    VALUES (0), (1)
),
priced AS (
    SELECT e.eid, e.a, e.b, e.gain, e.color, o.discount,
           CASE WHEN o.discount = 1 THEN e.fee / 2 ELSE e.fee END AS charge
    FROM edges AS e
    CROSS JOIN opt AS o
),
walk(jid, dst, budget, hop_limit, node, depth, total_fee,
     gain_hi, gain_lo, used_discount, last_color, visited, path, path_key) AS (
    SELECT jid, dst, budget, hops, src, 0, 0,
           0, 0, 0, NULL, ',' || hex(src) || ',', '', ''
    FROM jobs
    UNION ALL
    SELECT w.jid, w.dst, w.budget, w.hop_limit, e.b, w.depth + 1,
           w.total_fee + e.charge,
           w.gain_hi + e.gain / 1000000000,
           w.gain_lo + e.gain % 1000000000,
           w.used_discount + e.discount, e.color,
           w.visited || hex(e.b) || ',',
           CASE WHEN w.depth = 0 THEN CAST(e.eid AS TEXT)
                ELSE w.path || ',' || CAST(e.eid AS TEXT) END,
           w.path_key || printf('%04d', e.eid)
    FROM walk AS w
    JOIN priced AS e ON e.a COLLATE BINARY = w.node
    WHERE w.node COLLATE BINARY <> w.dst
      AND w.depth < w.hop_limit
      AND w.used_discount + e.discount <= 1
      AND (w.last_color IS NULL OR e.color COLLATE BINARY <> w.last_color)
      AND instr(w.visited, ',' || hex(e.b) || ',') = 0
      AND e.charge <= w.budget - w.total_fee
),
finish AS (
    SELECT jid, depth, total_fee, path, path_key,
           gain_hi + gain_lo / 1000000000
               - (gain_lo % 1000000000 < 0) AS hi,
           (gain_lo % 1000000000 + 1000000000) % 1000000000 AS lo
    FROM walk
    WHERE node COLLATE BINARY = dst
),
ranked AS (
    SELECT finish.*,
           ROW_NUMBER() OVER (
               PARTITION BY jid
               ORDER BY hi DESC, lo DESC, total_fee, depth, path_key COLLATE BINARY
           ) AS rn
    FROM finish
)
SELECT j.jid,
       CASE
           WHEN r.rn IS NULL THEN NULL
           WHEN r.hi BETWEEN 0 AND 9223372036
                AND (r.hi < 9223372036 OR r.lo <= 854775807)
               THEN r.hi * 1000000000 + r.lo
           WHEN r.hi BETWEEN -9223372037 AND -1
                AND (r.hi > -9223372037 OR r.lo >= 145224192)
               THEN (r.hi + 1) * 1000000000 + (r.lo - 1000000000)
           WHEN r.hi < 0
               THEN printf('-%d%09d', -r.hi - (r.lo <> 0),
                           (1000000000 - r.lo) % 1000000000)
           ELSE printf('%d%09d', r.hi, r.lo)
       END AS total_gain,
       r.total_fee,
       r.path
FROM jobs AS j
LEFT JOIN ranked AS r ON r.jid = j.jid AND r.rn = 1
ORDER BY j.jid;