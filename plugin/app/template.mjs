// This seed contains public model identifiers only. Never build it from a user's vault.
function model(id, name, role, contextWindow) {
  const go = !role;
  return {
    id, alias:id, name, enabled:true, inputs:["text","image"], reasoning:true,
    thinking:{ mode:"anthropic-adaptive", efforts:["low","medium","high",go?"max":"xhigh"], defaultLevel:role==="orchestrator"?"xhigh":"high" },
    contextWindow, maxTokens:128000, defaultMaxOut:go?32768:16384, supportsTools:true,
    ...(role?{roles:[role]}:{})
  };
}
export function seed(port=24180){
  return {
    schemaVersion:1,
    server:{host:"127.0.0.1",port,readTimeoutSec:60,writeTimeoutSec:600,upstreamTimeoutSec:300,logPrompts:false},
    providers:[
      {id:"chatgpt-sub",name:"ChatGPT Subscription",enabled:true,api:"openai-responses",baseUrl:"https://chatgpt.com/backend-api/codex",auth:"chatgpt-oauth",source:"chatgpt",
       models:[model("gpt-6.3-astra","GPT-6.3-Astra","orchestrator",272000),model("gpt-6.2-sol","GPT-6.2-Sol","executor",500000)]},
      {id:"opencode-go",name:"OpenCode Go",enabled:false,api:"openai-compatible",baseUrl:"https://opencode.ai/zen/go/v1",auth:"bearer",source:"manual",
       models:[model("deepseek-v4.1-flash","deepseek-v4.1-flash",null,500000)]}
    ],
    routing:{defaultModel:"",tierMap:{flash:"",flash_lite:"",pro:""},subagentRoutingEnabled:true,backgroundGuard:false,
      backgroundModel:"opencode-go/deepseek-v4.1-flash",backgroundEffort:"minimal",multimodalAutoRoute:true,
      multimodalModel:"",fallbackEnabled:false,fallbackOrder:[],promptCacheControl:true},
    guardrails:{maxRequestsPerMinute:120,maxConcurrent:12,breakerFailureLimit:5,breakerCooldownSec:30,maxRetries:2},
    antigravity:{exposeTierAliases:false,modelPrefix:"",unlockOrchestrator:false},
    update:{mode:"off",checkIntervalHours:24}
  };
}
