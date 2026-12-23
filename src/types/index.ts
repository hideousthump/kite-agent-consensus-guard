/**
 * Core Type Definitions for kite-agent-consensus-guard
 * Compatible with KiteAI x402 Protocol Specifications (eip155:2368)
 */

/**
 * Payment requirement issued by a payee under the x402 scheme.
 *
 * Describes what a payer must satisfy before a request is considered settled.
 * Amounts are expressed in the smallest unit of `tokenAddress` (e.g. wei for
 * native tokens) and must be compared as `bigint` to avoid precision loss.
 */
export interface X402PaymentRequirement {
  /** Payment scheme identifier; always `"x402"` for this protocol. */
  scheme: "x402";
  /** Target Kite network the requirement applies to. */
  network: "kite-testnet" | "kite-mainnet";
  /** EIP-155 chain id; `2368` for Kite Testnet. */
  chainId: number;
  /** Address that receives the payment. */
  payee: string;
  /** Required amount in the token's smallest unit. */
  amount: bigint;
  /** ERC-20 token contract address used for settlement. */
  tokenAddress: string;
  /** Unique nonce preventing replay of the same requirement. */
  nonce: string;
  /** Unix timestamp (seconds) after which the requirement is no longer valid. */
  expiry: number;
}

/**
 * Signed proof that a payment requirement was fulfilled on-chain.
 *
 * Produced by the payer and verified by the consensus guard before an
 * execution record can transition to `VERIFIED`.
 */
export interface X402Receipt {
  /** Unique identifier of the receipt, used for deduplication. */
  receiptId: string;
  /** Address that sent the payment. */
  payer: string;
  /** Address that received the payment. */
  payee: string;
  /** Settled amount in the token's smallest unit. */
  amount: bigint;
  /** Hex-encoded signature over the receipt payload. */
  signature: string;
  /** Unix timestamp (seconds) when the receipt was created. */
  timestamp: number;
  /** Block number of the settlement transaction, if already mined. */
  blockNumber?: number;
}

/**
 * Runtime configuration for a single consensus agent.
 */
export interface AgentConfig {
  /** Stable identifier of the agent within the quorum. */
  agentId: string;
  /** Address used to sign votes and submit settlements. */
  accountAddress: string;
  /** JSON-RPC endpoint for the target Kite network. */
  rpcEndpoint: string;
  /** Minimum amount (smallest unit) required before settlement is attempted. */
  settlementThreshold: bigint;
  /** Maximum time in milliseconds to wait for RPC or quorum responses. */
  timeoutMs: number;
}

/**
 * Lifecycle status of an execution record:
 * - PENDING: awaiting quorum verification
 * - VERIFIED: quorum reached and receipt accepted
 * - FAILED: verification or settlement failed
 */
export type ExecutionStatus = "PENDING" | "VERIFIED" | "FAILED";

/**
 * Record of a single execution tracked by the consensus guard.
 *
 * `payloadDigest` binds the record to the exact request payload, while
 * `receipt` is populated once a payment has been observed and accepted.
 */
export interface ExecutionRecord {
  /** Unique identifier of the execution record. */
  id: string;
  /** Current lifecycle status of the record. */
  status: ExecutionStatus;
  /** Unix timestamp (seconds) when the record was created. */
  timestamp: number;
  /** Digest of the request payload used for quorum verification. */
  payloadDigest: string;
  /** Accepted payment receipt, present once settlement is observed. */
  receipt?: X402Receipt;
}
