// FDE track (G-06, GTM-39): the AI stack as theory, layer by layer. Alex's own track, not Clay coursework.
// Ported from the "AI Stack Pathway" page (6 Dec 2026). Sub-layer ids are unit_ids once synced: NEVER rename;
// they are stored as `fde-<id>`. Order is guidance only: nothing is locked.

export type FdeCoverage = 'covered' | 'partial' | 'gap'

export interface FdeSub {
  id: string
  t: string
  /** How the old FDE plan's AI domain (D5) covered it. */
  fde: FdeCoverage
  fdeNote?: string
  /** Core ideas. */
  c: string[]
  tools: string
  /** How it pairs with Alex's Clay / post-Clay / Hub work. */
  pair: string
  /** Explain-it-back: [question, answer]. */
  qs: [string, string][]
  /** Sources: [title, https url]. */
  src: [string, string][]
}

export interface FdeLayer {
  id: string
  n: number
  t: string
  tag: string
  why: string
  subs: FdeSub[]
}

export interface FdeRoutePhase {
  t: string
  d: string
  ids: string[]
}

export const FDE_VERIFIED_ON = '2026-12-06'

export const FDE_LAYERS: FdeLayer[] = [
{id:"substrate",n:1,t:"Substrate",tag:"Compute, chips, power",why:"Every capability and every price above is set here: how many FLOPs and how much memory bandwidth the world can buy.",subs:[
 {id:"s-accel",t:"Accelerators and memory bandwidth",fde:"gap",
  c:["GPUs and TPUs win because transformer maths is dense matrix multiplication, which parallelises across thousands of cores.","For inference, the bottleneck is usually memory bandwidth (moving weights and the KV cache from HBM), not raw FLOPs. That is why decode speed tracks HBM bandwidth.","Precision is a lever: FP16/BF16 for training, FP8/INT8/INT4 for serving, trading a little accuracy for large speed and memory gains.","Roofline thinking: a workload is compute-bound or memory-bound; batching moves decode from memory-bound toward compute-bound."],
  tools:"NVIDIA H100/H200/B200, Google TPU, AWS Trainium, CUDA, HBM",
  pair:"Explains why Clay credits and model choice are priced the way they are: a bigger model costs more because it moves more bytes per token.",
  qs:[["Why is generating tokens one at a time usually memory-bound?","Each new token needs every weight read from memory once, but does little arithmetic per byte at batch size 1. Throughput is capped by HBM bandwidth until you batch many requests together."],["What does lowering precision buy and cost?","Halving bytes per weight roughly halves memory and bandwidth per token, so more fits per GPU and decode is faster. The cost is some quality loss, which grows at very low bit widths."]],
  src:[["Making Deep Learning Go Brrrr (Horace He)","https://horace.io/brrr_intro.html"],["How to Scale Your Model (Google DeepMind)","https://jax-ml.github.io/scaling-book/"]]},
 {id:"s-cluster",t:"Clusters, interconnect and parallelism",fde:"gap",
  c:["Frontier models do not fit on one chip. Training splits the work: data parallel (copies of the model on different batches), tensor parallel (one layer split across chips), pipeline parallel (layers on different chips).","Interconnect bandwidth (NVLink inside a node, InfiniBand or Ethernet between nodes) decides how far a job scales before communication dominates.","Mixture-of-experts adds expert parallelism: tokens are routed to experts living on different devices."],
  tools:"NVLink, InfiniBand, Megatron-LM, DeepSpeed, PyTorch FSDP",
  pair:"Background for reading lab announcements and pricing changes in discovery calls; you can explain why a capability jump arrives when a cluster comes online.",
  qs:[["Data parallel vs tensor parallel in one sentence each?","Data parallel: every device holds the whole model and sees different examples, then gradients are averaged. Tensor parallel: one layer's matrices are split across devices, which talk every layer."],["Why does interconnect matter as much as chip count?","Parallel training exchanges gradients or activations constantly. If the links are slow, chips wait on communication and adding chips stops adding speed."]],
  src:[["Megatron-LM (Shoeybi et al., 2019)","https://arxiv.org/abs/1909.08053"],["Switch Transformers / MoE (Fedus et al., 2021)","https://arxiv.org/abs/2101.03961"]]},
 {id:"s-energy",t:"Power, cost curves and the compute economy",fde:"gap",
  c:["Data-centre power and grid access are now gating constraints on new capacity.","The price per unit of capability has fallen fast, often by an order of magnitude a year for a fixed quality level, as hardware, algorithms and serving improve.","Capex is concentrated in a few hyperscalers and labs; that concentration shapes who sets prices and who can train frontier models."],
  tools:"Hyperscaler capex reports, Epoch AI data, model price sheets",
  pair:"Feeds the buyer's business case (M5): costs that fall each year change the ROI timeline you model.",
  qs:[["Why can a use case that is uneconomic today be fine next year?","Inference cost per unit of quality keeps falling, so the same workflow at the same quality usually gets much cheaper within a year or two."],["What constrains new frontier capacity besides chips?","Power and grid connections, cooling, sites, and the capital to build them."]],
  src:[["Epoch AI: trends in machine learning","https://epoch.ai/trends"]]}
]},
{id:"model",n:2,t:"Model architecture",tag:"What a model is",why:"The mechanics behind every behaviour you will debug later: why models miscount letters, lose the middle of long prompts, or confidently invent.",subs:[
 {id:"m-token",t:"Tokenization",fde:"gap",
  c:["Models read tokens, not characters or words. Byte-pair encoding merges frequent byte sequences into a vocabulary of roughly 50k–250k tokens.","An English word averages a little over one token; code, numbers and other languages often cost more per word.","Tokenization explains quirks: miscounting letters in a word, uneven arithmetic, and why pricing and context limits are quoted in tokens."],
  tools:"tiktoken, Anthropic token counting API, Hugging Face tokenizers",
  pair:"Clay credits and AI column costs scale with tokens in and out; long enrichment prompts on thousands of rows are a token bill.",
  qs:[["Why might a model fail to count the r's in a word?","It sees the word as one or a few tokens, not as letters, so letter-level facts are not directly visible to it."],["Why are prices and context windows quoted in tokens?","Compute and memory scale with the number of tokens processed and stored, not with words or characters."]],
  src:[["Let's build the GPT Tokenizer (Karpathy)","https://www.youtube.com/watch?v=zduSFxRajkE"]]},
 {id:"m-embed",t:"Embeddings and vector space",fde:"gap",
  c:["Each token becomes a vector; meaning is encoded as position and direction in a high-dimensional space.","Similar meanings land near each other, which is what semantic search, clustering and lookalike matching exploit.","Embedding models (separate from chat models) turn whole sentences or documents into one vector for retrieval. Cosine similarity is the usual distance."],
  tools:"OpenAI / Voyage / Cohere embedding models, pgvector, sentence-transformers",
  pair:"The theory behind company lookalikes in Clay (AI-Powered GTM Automation) and behind fuzzy matching in your account-hierarchy unit (M6).",
  qs:[["What does cosine similarity measure?","The angle between two vectors, ignoring length: how aligned two meanings are."],["Why use a separate embedding model for search instead of the chat model?","It is trained to map texts to single vectors where distance tracks relevance, and it is far cheaper to run over many documents."]],
  src:[["word2vec (Mikolov et al., 2013)","https://arxiv.org/abs/1301.3781"],["Sentence-BERT (Reimers and Gurevych, 2019)","https://arxiv.org/abs/1908.10084"]]},
 {id:"m-attn",t:"Attention and the transformer block",fde:"gap",
  c:["Self-attention lets every token weigh every earlier token: queries are compared with keys, and the scores mix the values.","A transformer stacks blocks of attention plus a feed-forward network, with residual connections and normalisation. Multiple heads attend to different relations at once.","Decoder-only models (GPT, Claude, Llama) predict the next token from everything before it. That single objective, at scale, produces most of their abilities.","Attention cost grows with the square of sequence length, which drives most long-context engineering."],
  tools:"Claude, GPT, Gemini, Llama (all transformer-based)",
  pair:"Grounds the 'explain your choices' part of the Clay certification interview when your table uses AI columns.",
  qs:[["What are queries, keys and values for?","A token's query is compared with other tokens' keys to score relevance; those scores weight the values that get mixed into its new representation."],["Why is long context expensive?","Standard attention compares every token with every other, so compute and memory grow with the square of length."]],
  src:[["Attention Is All You Need (Vaswani et al., 2017)","https://arxiv.org/abs/1706.03762"],["The Illustrated Transformer (Alammar)","https://jalammar.github.io/illustrated-transformer/"],["Let's build GPT (Karpathy)","https://www.youtube.com/watch?v=kCc8FmEb1nY"]]},
 {id:"m-context",t:"Context windows and long-context behaviour",fde:"gap",
  c:["The context window is everything the model can attend to in one call: system prompt, history, documents, tool results.","Bigger windows are not uniform memory: recall is often weaker in the middle of long inputs than at the start or end.","Position encodings (such as RoPE) and efficient attention make 100k–1M token windows possible, but cost and latency still scale with what you put in."],
  tools:"Claude 200k–1M windows, Gemini long context, prompt caching",
  pair:"Why a Claygent prompt with a huge pasted page performs worse than a focused one.",
  qs:[["What is the 'lost in the middle' effect?","Models tend to use information at the beginning and end of a long context better than information buried in the middle."],["Does a 1M-token window mean you should send 1M tokens?","No. Cost and latency grow with input, and focused context usually gives better answers. Retrieve or summarise instead."]],
  src:[["Lost in the Middle (Liu et al., 2023)","https://arxiv.org/abs/2307.03172"]]}
]},
{id:"training",n:3,t:"Training and adaptation",tag:"How capability is made",why:"Pretraining gives knowledge, post-training gives behaviour, and adaptation fits a model to a job. Knowing which is which tells you what you can change.",subs:[
 {id:"t-pre",t:"Pretraining and scaling laws",fde:"gap",
  c:["Pretraining is next-token prediction over trillions of tokens of text and code. Knowledge and general skills come from here.","Scaling laws: loss falls predictably as a power law in parameters, data and compute.","Chinchilla showed many models were undertrained: compute-optimal training uses roughly 20 tokens per parameter. Modern models often train far past that to make inference cheaper.","A knowledge cutoff exists because pretraining data stops at a date."],
  tools:"Frontier labs' model cards, open-weight models (Llama, Mistral, Qwen)",
  pair:"Why a model knows Clay in general but not this week's Clay features, and why Claygent web research beats asking the model from memory.",
  qs:[["What does a scaling law predict?","How much the training loss drops as you increase parameters, data or compute, following a smooth power law."],["Why train smaller models on more tokens than 'compute-optimal'?","Inference is paid on every request; a smaller, longer-trained model is cheaper to serve at similar quality."]],
  src:[["Scaling Laws for Neural Language Models (Kaplan et al., 2020)","https://arxiv.org/abs/2001.08361"],["Chinchilla (Hoffmann et al., 2022)","https://arxiv.org/abs/2203.15556"],["GPT-3 (Brown et al., 2020)","https://arxiv.org/abs/2005.14165"]]},
 {id:"t-post",t:"Post-training: SFT, RLHF, RLAIF and DPO",fde:"gap",
  c:["Supervised fine-tuning teaches the assistant format from example conversations.","RLHF trains a reward model on human preference pairs, then optimises the model against it. RLAIF and Constitutional AI use model feedback guided by written principles.","DPO reaches a similar result directly from preference pairs, without a separate reward model or RL loop.","Post-training shapes tone, refusals, honesty and tool use, and can trade off helpfulness against harmlessness."],
  tools:"Anthropic Constitutional AI, OpenAI InstructGPT lineage, TRL library",
  pair:"Why the same prompt behaves differently across models and versions; worth knowing when a Clay AI column changes behaviour after a model swap.",
  qs:[["What problem does RLHF solve that pretraining does not?","Pretraining imitates text; RLHF steers the model toward outputs people prefer: helpful, honest, safe, well formatted."],["How does Constitutional AI differ from RLHF?","It replaces much of the human labelling with model-generated critiques and preferences guided by a written set of principles."]],
  src:[["InstructGPT (Ouyang et al., 2022)","https://arxiv.org/abs/2203.02155"],["Constitutional AI (Bai et al., 2022)","https://arxiv.org/abs/2212.08073"],["DPO (Rafailov et al., 2023)","https://arxiv.org/abs/2305.18290"]]},
 {id:"t-reason",t:"Reasoning models and test-time compute",fde:"gap",
  c:["Chain-of-thought showed models answer harder problems when they write intermediate steps.","Reasoning models are trained with reinforcement learning on verifiable tasks to think longer before answering; quality rises with thinking tokens spent.","This adds a new scaling axis: spend more compute at inference instead of training a bigger model. It costs latency and tokens."],
  tools:"Claude extended thinking, OpenAI o-series, Gemini thinking, DeepSeek-R1",
  pair:"When to pay for extended thinking in a scoring or routing step vs a cheap fast model for bulk enrichment.",
  qs:[["What is test-time compute?","Spending more computation while answering (longer reasoning, multiple samples) to get a better answer from the same model."],["When is a reasoning model the wrong choice?","High-volume, simple extraction or classification, where latency and cost matter more than multi-step reasoning."]],
  src:[["Chain-of-Thought Prompting (Wei et al., 2022)","https://arxiv.org/abs/2201.11903"],["DeepSeek-R1 (2025)","https://arxiv.org/abs/2501.12948"]]},
 {id:"t-adapt",t:"Adaptation: fine-tuning, LoRA and distillation",fde:"gap",
  c:["Fine-tuning continues training on your examples to change style, format or narrow skills. It is a weak way to add facts; retrieval is usually better for knowledge.","LoRA trains small low-rank matrices instead of all weights, making adaptation cheap and swappable.","Distillation trains a small model to imitate a large one, often the route to cheap, fast production models.","Order of attack: prompt first, then retrieval, then fine-tune when the behaviour is stable and the volume justifies it."],
  tools:"OpenAI / Bedrock fine-tuning, Hugging Face PEFT, Unsloth",
  pair:"The build-vs-buy question a buyer will ask in discovery: 'do we need to fine-tune?' Usually no; prompting plus retrieval first.",
  qs:[["Why is fine-tuning a poor way to add company facts?","It changes behaviour more reliably than it stores retrievable facts, and facts go stale. Retrieval keeps knowledge current and citable."],["What does LoRA change?","It freezes the base weights and trains small add-on matrices, so adaptation needs far less memory and can be swapped per task."]],
  src:[["LoRA (Hu et al., 2021)","https://arxiv.org/abs/2106.09685"],["Distilling the Knowledge in a Neural Network (Hinton et al., 2015)","https://arxiv.org/abs/1503.02531"]]}
]},
{id:"inference",n:4,t:"Inference and serving",tag:"Running models in production",why:"Where latency, throughput and cost are decided. Most production problems that look like 'the model' are really serving choices.",subs:[
 {id:"i-decode",t:"Decoding and sampling",fde:"gap",
  c:["The model outputs a probability for every next token; decoding picks one.","Temperature reshapes the distribution: low is focused and repeatable, high is varied. Top-p and top-k cut off the tail.","Low temperature reduces variance but does not guarantee correctness; a confident wrong answer stays wrong.","Structured decoding constrains output to a schema or grammar."],
  tools:"API parameters (temperature, top_p, max_tokens, stop), JSON/structured output modes",
  pair:"Why AI formulas in Clay should run at low temperature for classification, and higher for copy variants (Email Sequencer AI snippets).",
  qs:[["What does temperature 0 give you?","Near-deterministic output: the most likely token at each step. Good for extraction and classification, not a correctness guarantee."],["Why do two runs of the same prompt differ?","Sampling picks from a distribution; with temperature above zero, different tokens get chosen."]],
  src:[["The Curious Case of Neural Text Degeneration (Holtzman et al., 2019)","https://arxiv.org/abs/1904.09751"]]},
 {id:"i-kv",t:"KV cache, batching and latency",fde:"gap",
  c:["Inference has two phases: prefill (read the whole prompt, compute-heavy) and decode (one token at a time, memory-heavy).","The KV cache stores past keys and values so each new token does not recompute the prompt. It grows with context length and is a main memory cost.","Continuous batching and paged KV memory let servers mix many requests and lift throughput.","Latency metrics: time to first token (prefill) and tokens per second (decode)."],
  tools:"vLLM, TensorRT-LLM, SGLang, TGI",
  pair:"Explains why a long-context Claygent run is slow to start, and why streaming matters in a live demo (M5 demo unit).",
  qs:[["Prefill vs decode?","Prefill processes the whole prompt in parallel and sets time to first token; decode generates tokens one by one and sets tokens per second."],["What does the KV cache save?","Recomputing keys and values for every earlier token at every step; it trades memory for speed."]],
  src:[["PagedAttention / vLLM (Kwon et al., 2023)","https://arxiv.org/abs/2309.06180"],["FlashAttention (Dao et al., 2022)","https://arxiv.org/abs/2205.14135"]]},
 {id:"i-cost",t:"Cost levers: caching, quantization, speculative decoding",fde:"gap",
  c:["Prompt caching reuses the processed prefix of repeated prompts, cutting cost and latency for long shared system prompts or documents.","Quantization shrinks weights to 8 or 4 bits for cheaper serving.","Speculative decoding drafts tokens with a small model and verifies them with the large one in parallel, keeping quality while speeding decode.","Batch APIs trade latency for a large discount on non-urgent work."],
  tools:"Anthropic prompt caching, Message Batches API, GPTQ/AWQ, llama.cpp",
  pair:"Directly maps to credit optimisation in Clay ('Best Practices To Maximize Your Credits', 'Transform with AI Formulas and Optimize Credits').",
  qs:[["When does prompt caching pay off?","When many requests share a long identical prefix, such as a big system prompt, a rubric or a reference document."],["How does speculative decoding keep quality?","The large model verifies the small model's drafted tokens and only accepts those it would have produced, so output matches the large model."]],
  src:[["Speculative Decoding (Leviathan et al., 2022)","https://arxiv.org/abs/2211.17192"],["Anthropic prompt caching docs","https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching"]]},
 {id:"i-route",t:"Gateways, routing and multi-model",fde:"gap",
  c:["Production systems rarely use one model: route easy requests to small cheap models and hard ones to frontier models.","A gateway centralises keys, logging, fallbacks, rate limits and cost tracking across providers.","Fallback and retry policies matter as much as model choice for reliability."],
  tools:"Vercel AI Gateway, OpenRouter, LiteLLM, Bedrock, Vertex",
  pair:"The 'which model for which column' decision in Clay workflows, and the vendor-risk answer in a buyer's security review.",
  qs:[["Why route between models?","Most requests do not need the most capable model; routing cuts cost and latency while reserving quality for hard cases."],["What does a gateway give you besides routing?","One place for keys, observability, spend limits, fallbacks and provider switching."]],
  src:[["Anthropic: choosing a model","https://docs.anthropic.com/en/docs/about-claude/models/overview"]]}
]},
{id:"data",n:5,t:"Data and retrieval",tag:"Getting the right facts in",why:"Models know the past in general; your use case needs specific, current facts. This layer decides what the model gets to see.",subs:[
 {id:"d-pipe",t:"Data pipelines and enrichment",fde:"partial",fdeNote:"Partly in old D3 signal/data engineering units",
  c:["Garbage in, garbage out still rules: most AI quality problems are data problems.","Enrichment waterfalls query several providers in order until one returns a value, trading cost against coverage.","Normalisation, dedupe and provenance (where a value came from, when) are what make enriched data trustworthy.","Signals are events with a timestamp and a source; freshness decays their value."],
  tools:"Clay waterfalls, Supabase/Postgres, n8n, dbt",
  pair:"Core of Clay Modules 1–3 (Automated Outbound waterfalls, CRM Enrichment, Signals & ABM) and your signal pipeline (Notion → Supabase → evals).",
  qs:[["Why order a waterfall by cost and accuracy?","Cheap, accurate providers first; you only pay for expensive ones on rows the earlier ones missed."],["What is provenance and why record it?","Which source produced a value and when. It lets you judge trust, debug errors and refresh stale data."]],
  src:[["Clay University: Automated Outbound","https://university.clay.com/courses/automated-outbound"]]},
 {id:"d-vector",t:"Chunking and vector search",fde:"gap",
  c:["Documents are split into chunks, embedded, and stored in a vector index; a query is embedded and the nearest chunks are returned.","Chunk size is a trade-off: small chunks retrieve precisely but lose context; large ones keep context but dilute relevance.","Approximate nearest-neighbour indexes (HNSW, IVF) make search fast at scale.","Metadata filters (date, account, source) are often worth more than a better embedding."],
  tools:"pgvector, Pinecone, Weaviate, Turbopuffer, LlamaIndex",
  pair:"How you would build a 'knowledge hub' for reps, like Clay's AI Knowledge Hub lesson in Clay 101.",
  qs:[["Why not embed whole documents?","One vector cannot represent many topics well; relevant passages get diluted, and you waste context sending the whole thing."],["What is an ANN index?","A structure that finds nearly the closest vectors very fast, trading a little recall for large speed gains."]],
  src:[["Pinecone: chunking strategies","https://www.pinecone.io/learn/chunking-strategies/"],["HNSW (Malkov and Yashunin, 2016)","https://arxiv.org/abs/1603.09320"]]},
 {id:"d-rag",t:"Hybrid search, reranking and RAG",fde:"gap",
  c:["Retrieval-augmented generation puts retrieved passages in the prompt so the model answers from them and can cite them.","Hybrid search combines keyword (BM25) with vector search; keywords catch names and IDs that embeddings blur.","A reranker (cross-encoder) rescores the top results with the query, usually the biggest quality win per effort.","Contextual retrieval adds a short summary of the source document to each chunk before embedding."],
  tools:"Cohere Rerank, Elasticsearch/OpenSearch BM25, Anthropic contextual retrieval",
  pair:"The pattern behind Claygent with web sources: retrieve, then generate from what was found, with sources you can check.",
  qs:[["Why add keyword search to vector search?","Exact terms like product names, IDs and acronyms are often missed by embeddings; BM25 matches them precisely."],["What does a reranker do that the first search does not?","It reads the query and each candidate together, which judges relevance far better than comparing two separate vectors."]],
  src:[["RAG (Lewis et al., 2020)","https://arxiv.org/abs/2005.11401"],["Anthropic: Contextual Retrieval","https://www.anthropic.com/news/contextual-retrieval"]]},
 {id:"d-entity",t:"Entity resolution and knowledge graphs",fde:"partial",fdeNote:"Old d3-sde-identity unit; now your M6 build",
  c:["Entity resolution decides when two records are the same company or person despite different names, domains or formats.","Hierarchies (parent, subsidiary, brand) and relationships are graph-shaped; a knowledge graph stores them as nodes and edges.","Confidence should be separate per claim: ownership, buyer authority and intro path are different facts.","Graph RAG retrieves over relationships, not just text similarity."],
  tools:"Clay + HG Insights, Neo4j, Splink, Senzing",
  pair:"Your M6 unit d3-sde-identity (account hierarchy and whitespace) and the HG Insights lesson 'Mapping Company Relationships and Ownership'.",
  qs:[["Why keep separate confidence for ownership and buyer authority?","A subsidiary can be certainly owned by the parent while the parent's buyer has no authority over it; one score would hide that."],["What makes a shared domain a trap?","Different legal entities can share a domain, or one entity can use many, so domain alone over-merges or under-merges."]],
  src:[["Clay: Mapping Company Relationships and Ownership","https://university.clay.com/lessons/mapping-company-relationships-and-ownership"],["Microsoft GraphRAG (Edge et al., 2024)","https://arxiv.org/abs/2404.16130"]]}
]},
{id:"context",n:6,t:"Context and prompting",tag:"The harness, part one",why:"The cheapest, fastest lever on quality. Most of what Clay calls an AI column is a prompt plus context.",subs:[
 {id:"c-prompt",t:"Prompt design",fde:"covered",fdeNote:"Old d5-llm, d5-prompt-craft",
  c:["Clear role, task, inputs and output format beat clever wording. Treat a prompt like a brief to a smart new hire.","Few-shot examples set format and edge-case handling better than description alone.","Ask for reasoning before the answer when the task needs it; separate instructions from data with clear delimiters such as XML tags.","Prompts are code: version them and test them against fixed examples."],
  tools:"Claude, Claygent, Anthropic prompt generator",
  pair:"Clay's 'Prompt Engineering Crash Course' (Limitless Research), the 11 Claygent prompts, and every AI column in your certification table.",
  qs:[["Why do examples often beat instructions?","They show the exact format and how to handle edge cases, which is easier for the model to copy than to infer from prose."],["Why separate instructions from data?","So the model does not treat data (a scraped page, a CRM note) as instructions, and so it is clear what to act on."]],
  src:[["Anthropic: prompt engineering overview","https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview"],["Clay: Prompt Engineering Crash Course","https://university.clay.com/lessons/prompt-engineering-crash-course-limitless-research"]]},
 {id:"c-struct",t:"Structured output and tool schemas",fde:"partial",fdeNote:"Old d5-ct-tool-design",
  c:["Asking for JSON that matches a schema turns free text into data other steps can use.","Tool (function) definitions are schemas plus descriptions; the description is a prompt and decides when the model calls the tool.","Constrain choices with enums, validate every output, and design for the failure case."],
  tools:"JSON schema / structured outputs, tool use APIs, Zod, Pydantic",
  pair:"Clay AI formulas that return a category or score; 'Transform Data Into Clear Classifications'.",
  qs:[["Why use an enum for a classification output?","It limits answers to valid values, so downstream filters and routing never see a misspelt category."],["What decides whether a model calls a tool?","Mostly the tool's name and description, plus the conversation; a vague description causes missed or wrong calls."]],
  src:[["Anthropic: tool use","https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/overview"]]},
 {id:"c-ctx",t:"Context engineering and memory",fde:"covered",fdeNote:"Old d5-ct-context",
  c:["Context engineering is deciding what enters the window at each step: instructions, retrieved facts, tool results, history.","More context is not better; irrelevant or stale context degrades answers and costs money.","Techniques: just-in-time retrieval, summarising or compacting history, scratchpads, and long-term memory stored outside the model.","Memory is a product decision: what to remember, for how long, and who can see it."],
  tools:"Claude Projects, memory tools, LangGraph checkpointers",
  pair:"Why a Claygent with a tight, account-specific context beats one with a giant generic prompt; the same discipline in your pre-call briefs (M5 discovery).",
  qs:[["What is context engineering, beyond prompting?","Managing everything that enters the model's window across a whole task, not just writing the instruction."],["Why can adding context hurt?","Irrelevant material distracts attention and raises cost; important facts get lost among it."]],
  src:[["Anthropic: Effective context engineering for AI agents","https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents"]]}
]},
{id:"agents",n:7,t:"Agents and orchestration",tag:"The harness, part two",why:"When a model chooses its own next step. Powerful, and the place where cost, reliability and safety problems compound.",subs:[
 {id:"a-wf",t:"Workflows vs agents",fde:"covered",fdeNote:"Old d5-agentic-system",
  c:["A workflow follows code-defined steps; an agent decides its own steps in a loop with tools.","Start with the simplest pattern: one call, then prompt chaining, routing, parallelisation, orchestrator-workers, evaluator-optimiser. Use a full agent only when the path cannot be known in advance.","Agents trade predictability for flexibility, and errors compound over many steps."],
  tools:"Claude Agent SDK, n8n, LangGraph, Clay workflows and Functions",
  pair:"Clay Functions and workflows are mostly workflows; Claygent is a narrow agent. Your M5 AI-fluency unit asks you to name the approval gates.",
  qs:[["When is an agent worth it over a workflow?","When the steps depend on what is found along the way and cannot be scripted, and the task's value covers the extra cost and risk."],["Why do agent errors compound?","Each step can go wrong and later steps build on earlier ones; a 95%-reliable step repeated ten times succeeds only about 60% of the time."]],
  src:[["Anthropic: Building effective agents","https://www.anthropic.com/research/building-effective-agents"]]},
 {id:"a-tools",t:"Tool use, ReAct and MCP",fde:"covered",fdeNote:"Old d5-mcp-server, d5-sdk-mcp-governed",
  c:["ReAct interleaves reasoning with actions: think, call a tool, read the result, repeat.","The Model Context Protocol standardises how apps expose tools, resources and prompts to models, so one integration works across clients.","Tool design matters more than prompt tweaks: clear names, few overlapping tools, helpful error messages, and returning only what is needed."],
  tools:"MCP servers, Clay MCP, Claude Code, Claude desktop",
  pair:"Clay MCP for Reps and Clay MCP for Ops courses; you use MCP daily in this very workflow.",
  qs:[["What problem does MCP solve?","Every app building its own integration for every model; MCP gives one protocol so a tool server works with any compatible client."],["What makes a tool easy for a model to use well?","A clear name and description, distinct purpose, simple inputs, and concise results with useful errors."]],
  src:[["ReAct (Yao et al., 2022)","https://arxiv.org/abs/2210.03629"],["Model Context Protocol","https://modelcontextprotocol.io"],["Anthropic: Writing effective tools for agents","https://www.anthropic.com/engineering/writing-tools-for-agents"]]},
 {id:"a-multi",t:"Multi-agent systems and long-running work",fde:"partial",fdeNote:"Old d5-sdk-agent",
  c:["Multi-agent setups split work across specialised agents (a lead plus sub-agents), useful for broad research that parallelises.","They multiply token use and coordination failures; one strong agent is often better for tightly coupled tasks.","Long-running work needs durable state, retries, checkpoints and human handoffs, not one giant loop.","Sandboxes and permissions scope what an agent can touch."],
  tools:"Claude Agent SDK subagents, LangGraph, Temporal, Vercel Workflow",
  pair:"Your own setup of parallel sessions and subagents; the pattern behind enrichment at scale.",
  qs:[["When does multi-agent help?","When a task splits into independent parts, like broad research, so agents can work in parallel with separate contexts."],["Why does long-running agent work need durable state?","Calls fail, limits hit and people step in; without checkpoints a failure means starting over."]],
  src:[["Anthropic: How we built our multi-agent research system","https://www.anthropic.com/engineering/built-multi-agent-research-system"],["Lilian Weng: LLM-powered autonomous agents","https://lilianweng.github.io/posts/2023-06-23-agent/"]]}
]},
{id:"evals",n:8,t:"Evals and observability",tag:"Knowing it works",why:"The difference between a demo and a system. It is the AI version of a rule this Hub already runs on: no fabricated numbers.",subs:[
 {id:"e-design",t:"Eval design and error analysis",fde:"covered",fdeNote:"Old d5-eval-harness, d5-eo-seeded-suite, d5-eo-transcript-analysis",
  c:["Start from real outputs: read transcripts, label failures, and group them into failure modes before writing any metric.","A golden set is labelled examples with expected outputs or pass criteria; it turns 'feels better' into a number.","Assertions (code checks) are cheap and exact; use them before model-graded checks.","Re-run the suite on every prompt or model change: a regression log is the memory of what broke."],
  tools:"Braintrust, LangSmith, promptfoo, Inspect, plain spreadsheets",
  pair:"M8 d5-eval-harness (labelled cases against your certification builds) and d10-th-signal-precision.",
  qs:[["Why read outputs before choosing a metric?","You do not know the failure modes yet; metrics chosen up front often measure the wrong thing."],["What is a regression suite for?","Catching when a change fixes one case but breaks others that used to pass."]],
  src:[["Hamel Husain: Your AI product needs evals","https://hamel.dev/blog/posts/evals/"],["Anthropic: Create strong empirical evaluations","https://docs.anthropic.com/en/docs/test-and-evaluate/develop-tests"]]},
 {id:"e-judge",t:"LLM-as-judge and validating it",fde:"covered",fdeNote:"Old d5-eo-judge-validation",
  c:["A model can grade outputs against a rubric, which scales evaluation beyond code checks.","Judges have biases: position, verbosity, and self-preference.","Validate a judge against human labels before trusting it: measure agreement, then keep spot-checking.","Binary pass/fail with a written rationale is usually more reliable than 1–10 scores."],
  tools:"Claude as grader, Braintrust/LangSmith scorers",
  pair:"The same logic as the certification's own scoring: a rubric, a bar (23/25), and an examiner whose judgement you can predict.",
  qs:[["How do you know a judge is trustworthy?","Compare its verdicts with human labels on a sample and measure agreement; recheck after any change."],["Why prefer pass/fail to a 1–10 score?","It forces a clear standard, is easier to agree on, and drifts less between runs."]],
  src:[["Judging LLM-as-a-Judge (Zheng et al., 2023)","https://arxiv.org/abs/2306.05685"],["Eugene Yan: Evaluating LLM-evaluators","https://eugeneyan.com/writing/llm-evaluators/"]]},
 {id:"e-exp",t:"Experiments: A/B and causal inference",fde:"covered",fdeNote:"Old d4-exp-ab-design, d4-exp-causal",
  c:["Offline evals say a change is better on your test set; online experiments say it is better for real outcomes.","Randomise at the right unit (account, not email) to avoid contamination, size the sample, and set guardrail metrics before you look.","When you cannot randomise, use a holdout or quasi-experimental methods (difference-in-differences, matching) and state the limits."],
  tools:"PostHog experiments, Statsig, plain SQL",
  pair:"M8 d4-exp-ab-design and d4-exp-causal; Clay Ads match rates vs incremental pipeline.",
  qs:[["Why randomise by account rather than by contact?","Contacts at one account influence each other, so contact-level splits leak treatment into control."],["What does a holdout prove that a better match rate does not?","Whether the intervention caused extra pipeline, not just a better proxy."]],
  src:[["Trustworthy Online Controlled Experiments (Kohavi et al.)","https://experimentguide.com/"]]},
 {id:"e-obs",t:"Tracing and production monitoring",fde:"covered",fdeNote:"Old d5-obs-tracing",
  c:["Trace every call: inputs, outputs, model, tokens, latency, cost, and tool calls, linked by request.","Monitor drift: input mix, refusal rates, latency, cost per task, and sampled quality scores.","OpenTelemetry has semantic conventions for generative AI, so traces work across tools."],
  tools:"OpenTelemetry GenAI, Langfuse, LangSmith, Datadog LLM Observability",
  pair:"The Hub's 'instrumenting, awaiting first run' state is the honest version of this; your health check is a tiny monitor.",
  qs:[["What belongs in an LLM trace?","Prompt and response, model and parameters, token counts, latency, cost, tool calls and their results, tied to one request."],["What is drift here?","The live inputs or outputs shifting away from what you evaluated on, so quality changes without any code change."]],
  src:[["OpenTelemetry: GenAI semantic conventions","https://opentelemetry.io/docs/specs/semconv/gen-ai/"]]}
]},
{id:"safety",n:9,t:"Safety, security and governance",tag:"Trust and control",why:"What lets a buyer say yes. Security reviews, legal and the CISO live here, and so does this Hub's own PII guard.",subs:[
 {id:"g-align",t:"Alignment, hallucination and model behaviour",fde:"gap",
  c:["Hallucination is fluent output not grounded in fact; it comes from predicting plausible text, not looking things up.","Mitigations: ground answers in retrieved sources, ask for citations, allow 'I don't know', and verify.","Alignment is shaping models to be helpful, honest and harmless; interpretability research tries to see why models do what they do."],
  tools:"Anthropic model cards and system cards, citations APIs",
  pair:"Why every Claygent research column should cite sources, and why you check facts before they reach a prospect.",
  qs:[["Why do models hallucinate?","They generate the most plausible continuation; when they lack the fact, plausible and true diverge."],["What is the most effective everyday mitigation?","Ground the answer in retrieved, cited sources and give the model permission to say it does not know."]],
  src:[["Anthropic: reduce hallucinations","https://docs.anthropic.com/en/docs/test-and-evaluate/strengthen-guardrails/reduce-hallucinations"],["Anthropic: Mapping the mind of a large language model","https://www.anthropic.com/research/mapping-mind-language-model"]]},
 {id:"g-inject",t:"Prompt injection and AI security",fde:"gap",
  c:["Prompt injection: untrusted text (a web page, email, document) contains instructions the model follows.","The dangerous combination is private data plus untrusted content plus a way to send data out.","Defences are layered: least-privilege tools, human approval for risky actions, output filtering, and never trusting retrieved text as instructions.","The OWASP Top 10 for LLM applications is the security team's checklist."],
  tools:"OWASP LLM Top 10, guardrail classifiers, sandboxing",
  pair:"Claygent scraping arbitrary sites is exposure to injection; this is the vocabulary for a buyer's security review.",
  qs:[["What is the 'lethal trifecta'?","An agent with access to private data, exposure to untrusted content, and a way to communicate externally."],["Why can't you just tell the model to ignore injected instructions?","Models cannot reliably tell trusted instructions from data; defences must limit what the model can do, not just what it is told."]],
  src:[["OWASP Top 10 for LLM Applications","https://genai.owasp.org/llm-top-10/"],["Simon Willison: prompt injection series","https://simonwillison.net/series/prompt-injection/"]]},
 {id:"g-oversight",t:"Human oversight and autonomy levels",fde:"covered",fdeNote:"Old d5-ov-gates, d5-ov-autonomy-promotion",
  c:["Decide per action: fully automatic, human-approved, or human-only, based on reversibility and blast radius.","Promote autonomy with evidence: an action moves from approval to automatic only after a measured error rate.","Kill switches, escalation paths and audit logs are part of the design, not afterthoughts."],
  tools:"Approval queues, n8n human-in-the-loop, Claude Code permission modes",
  pair:"M8 d5-ov-gates; your Hub's publish gate and the required no-PII confirmation are exactly this pattern.",
  qs:[["What decides whether an action needs human approval?","How reversible it is and how much damage a mistake would do, weighed against volume."],["How should autonomy be increased?","Step by step, with measured error rates at each level before removing the human check."]],
  src:[["NIST AI Risk Management Framework","https://www.nist.gov/itl/ai-risk-management-framework"]]},
 {id:"g-priv",t:"Privacy, PII and regulation",fde:"gap",
  c:["PII in prompts and outputs is the main data risk: minimise, redact, and control where data is sent and stored.","Know the vendor terms: training on your data, retention, region, and zero-data-retention options.","Regulation: the EU AI Act sorts systems by risk; GDPR and CCPA govern personal data, including enriched prospect data."],
  tools:"Redaction libraries, vendor DPAs, EU AI Act",
  pair:"Your Hub's PII egress guard (assertPublicSafe), and the rule that Clay builds with real prospect data never publish unchecked.",
  qs:[["What are the three questions to ask any AI vendor about data?","Do they train on it, how long do they keep it, and where is it processed and stored?"],["Why does enrichment raise privacy issues?","It compiles personal data about people who did not provide it to you, which privacy laws regulate."]],
  src:[["EU AI Act overview","https://artificialintelligenceact.eu/"],["ICO: AI and data protection guidance","https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/artificial-intelligence/"]]}
]},
{id:"market",n:10,t:"Product, GTM and market",tag:"Where value is captured",why:"Where a commercial background is the edge: turning capability into adoption, pricing and revenue.",subs:[
 {id:"p-ux",t:"AI product patterns",fde:"gap",
  c:["Common patterns: copilot (assists a human), agent (acts with approval), and background automation.","Good AI UX shows sources, makes correction easy, sets expectations, and keeps a human in control of consequential steps.","Adoption depends on trust built through visible accuracy, not on capability alone."],
  tools:"Product teardowns: Clay, Cursor, Perplexity, Claude",
  pair:"Talking points for the PLG units (m7-plg-usage-queue, m7-plg-user-to-buyer): what makes users trust an AI product enough to expand.",
  qs:[["Copilot vs agent?","A copilot suggests and the human acts; an agent acts itself, ideally with approval for consequential steps."],["What builds trust in an AI feature?","Visible sources, consistent accuracy, easy correction and clear limits."]],
  src:[["Chip Huyen: AI Engineering (O'Reilly, 2025)","https://www.oreilly.com/library/view/ai-engineering/9781098166298/"]]},
 {id:"p-price",t:"Pricing and unit economics",fde:"partial",fdeNote:"Old d5-obs-roi",
  c:["AI products carry real marginal cost per use, unlike classic SaaS, so pricing moves toward usage, credits or outcomes.","Gross margin depends on model cost, routing and caching; falling model prices can be passed on or kept.","Outcome-based pricing (per resolved ticket, per meeting booked) aligns with value but shifts risk to the vendor."],
  tools:"Clay credits model, usage-based billing (Stripe, Orb, Metronome)",
  pair:"Clay's own credits are the live case study; your M5 business-case unit (d2-am-roi-model).",
  qs:[["Why do AI products often price on usage or credits?","Each use costs the vendor real compute, so flat seats can turn unprofitable for heavy users."],["What does outcome-based pricing change?","The vendor is paid per result, which aligns with buyer value but makes the vendor carry the risk of failure."]],
  src:[["Clay: Best Practices To Maximize Your Credits","https://university.clay.com/lessons/best-practices-to-maximize-your-credits"]]},
 {id:"p-fde",t:"The forward-deployed motion",fde:"partial",fdeNote:"Old d3-cap-3-consulting-sim (scoped only)",
  c:["Forward-deployed engineers sit with the customer, find the real workflow, build the first working version, and feed patterns back to product.","The motion exists because AI value depends on the customer's data, process and edge cases, which a demo never shows.","The commercial skill is the same as enterprise selling: discovery, a mutual plan, proof of value, and expansion."],
  tools:"Palantir-style deployment, Clay's GTM engineering role",
  pair:"Your whole profile: commercial discovery (M5) plus the technical depth of this pathway is the FDE combination.",
  qs:[["Why does AI favour a forward-deployed motion?","Value depends on each customer's data and workflow, so someone has to build the fit on site before it scales."],["What carries over from enterprise sales?","Discovery, multi-threading, success plans, proof of value and expansion."]],
  src:[["Clay: Forward Deployed GTM Engineer role","https://www.clay.com/careers"]]},
 {id:"p-mkt",t:"Market structure: labs, open vs closed",fde:"gap",
  c:["A few frontier labs lead on capability; open-weight models trail by months and win on control and cost.","Value is contested between model providers, clouds and applications; applications win where they own workflow and data.","Watch: price cuts, capability jumps, distribution deals and regulation, all of which reshape buyer conversations."],
  tools:"Lab release notes, Epoch AI, LMArena leaderboards",
  pair:"Your AI Stack Master workbook covers this layer in depth; use it as the reading for this sub-layer.",
  qs:[["Why choose an open-weight model?","Control (self-hosting, data never leaves), customisation, and cost at high volume, at some capability gap."],["Where do applications keep value?","Where they own the workflow, proprietary data and distribution, so a cheaper model does not displace them."]],
  src:[["LMArena leaderboard","https://lmarena.ai/"]]}
]}
]

/** "My route": theory paired with the Clay and post-Clay schedule. An order, not a gate. */
export const FDE_ROUTE: FdeRoutePhase[] = [
 {t:"Now, with Clay Modules 1–3",d:"Theory for what you use every day in Clay: prompts, enrichment data and credits.",ids:["c-prompt","c-struct","d-pipe","m-token","i-decode","i-cost","p-price"]},
 {t:"With post-Clay M4–M7",d:"The agent, retrieval and product layers behind the motion modules.",ids:["a-wf","a-tools","c-ctx","d-vector","d-rag","d-entity","m-embed","p-ux","p-fde"]},
 {t:"With M8 Stack depth",d:"Evals, experiments and governance: the same order as M8.",ids:["e-design","e-judge","e-exp","e-obs","g-oversight","g-inject","g-align","g-priv","a-multi"]},
 {t:"Foundations, any time in parallel",d:"How models are built and served. Nothing is locked; read these whenever.",ids:["m-attn","m-context","t-pre","t-post","t-reason","t-adapt","i-kv","i-route","s-accel","s-cluster","s-energy","p-mkt"]}
]
