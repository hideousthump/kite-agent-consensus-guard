# kite-agent-consensus-guard

[![KiteAI Ecosystem](https://img.shields.io/badge/Ecosystem-KiteAI-blue.svg)](https://gokite.ai)
[![Protocol](https://img.shields.io/badge/Protocol-x402-purple.svg)](https://x402.org)
[![Network](https://img.shields.io/badge/Network-Kite_Testnet_(2368)-green.svg)](https://rpc-testnet.gokite.ai)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> Multi-Agent Quorum Consensus, Threshold Signature Arbiter and Slashing Guard

---

## 🌟 Overview

**`kite-agent-consensus-guard`** is an open-source, production-grade protocol component designed for the **KiteAI** autonomous agent economy. Built directly on top of the **HTTP 402 (x402)** micro-settlement standard and Kite Chain (`eip155:2368`), this module provides seamless, cryptographic payment verification, state synchronization, and verifiable computation for decentralized AI agents.

### 🎯 Key Highlights
* **Native x402 Integration**: Out-of-the-box support for RFC-compliant HTTP 402 payment challenges and instantaneous signed receipt generation.
* **Autonomous Agent Readiness**: Designed for unattended AI worker swarms, orchestrators, and automated DeFi / DePIN pipelines.
* **Tamper-Resistant Verification**: Cryptographically anchored digests ensuring data integrity across high-concurrency RPC invocations.
* **Zero External Bloat**: Clean TypeScript architecture with minimal dependencies, optimized for edge nodes and serverless runtimes.

---

## 🏗️ Architecture

```
[ AI Agent Client / Consumer ]
            |
            | 1. HTTP Request (No Payment)
            v
[ AgentConsensusGuard Gateway ]
            |
            | 2. HTTP 402 Payment Required (WWW-Authenticate: x402 ...)
            v
[ Client signs x402 Receipt (Kite Chain) ]
            |
            | 3. Retry with X-Payment-Receipt: <signature>
            v
[ AgentConsensusGuard Verified Execution & State Anchor ]
```

---

## 📦 Installation

```bash
# Clone the repository
git clone https://github.com/hideousthump/kite-agent-consensus-guard.git
cd kite-agent-consensus-guard

# Install dependencies
npm install
```

---

## 🚀 Quick Start

```typescript
import { AgentConsensusGuard, X402PaymentHandler } from "@hideousthump/kite-agent-consensus-guard";

// 1. Configure the Agent
const config = {
  agentId: "agent-alpha-01",          // Unique identifier for this agent instance
  accountAddress: "0xYourKiteAddress...", // Kite Chain address used for settlement
  rpcEndpoint: "https://rpc-testnet.gokite.ai", // Kite Testnet RPC (eip155:2368)
  settlementThreshold: 1000000n,       // Minimum settlement amount in base units (bigint)
  timeoutMs: 5000,                     // Per-operation timeout in milliseconds
};

// 2. Initialize the Engine
//    The private key is used to sign x402 receipts and anchor state digests.
const engine = new AgentConsensusGuard(config, process.env.AGENT_PRIVATE_KEY!);
engine.initialize();

// 3. Process an autonomous task
//    `action` identifies the operation and `parameters` carries the task payload.
const result = engine.processOperation({
  action: "agent_inference",
  parameters: { model: "deepseek-r1", context_window: 8192 }
});

// The returned digest is a tamper-resistant anchor for the operation result.
console.log("Execution Digest:", result.payloadDigest);
```

### 📝 Usage Notes

* **Payment flow**: The first request without a payment header receives an HTTP 402 challenge. Clients should sign an x402 receipt on Kite Chain and retry with the `X-Payment-Receipt` header.
* **Error handling**: Wrap `processOperation` calls in `try/catch` to handle timeout, insufficient settlement, and signature verification failures.
* **BigInt values**: `settlementThreshold` must be passed as a `bigint` (note the `n` suffix) to avoid precision loss.

---

## 🧪 Testing

Run the included unit test suite:

```bash
npx ts-node test/engine.test.ts
```

All core state transitions and x402 payment handshakes are fully covered with deterministic assertions.

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details. Built with ❤️ for the KiteAI Autonomous Economy.
