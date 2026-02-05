// lib/types.ts

// Global chain types
export type Chain = 'starknet' | 'monad' | 'arbitrum';

export interface UserDeposit {
    amount: string;
    cycleId: string;
    transactionHash: string;
    blockNumber: string;
    timestamp: Date;
    chain: Chain;
  }
  
  export interface UserWithdrawal {
    cycleId: string;
    transactionHash: string;
    blockNumber: string;
    timestamp: Date;
    chain: Chain;
  }

  export interface UserYieldWithdrawal {
    amount: string;
    cycleId: string;
    transactionHash: string;
    blockNumber: string;
    timestamp: Date;
    chain: Chain;
}
  
  export interface User {
    _id?: string;
    address: string;
    deposits: UserDeposit[];
    withdrawalRequests: UserWithdrawal[];
    yieldWithdrawals: UserYieldWithdrawal[];
    totalYieldWithdrawn: string;
    createdAt: Date;
    lastActivity: Date;
    chain: Chain;
  }
  
  export interface Cycle {
    _id?: string;
    cycleId: string;
    status: 'started' | 'ended';
    startTime?: string;
    endTime?: string | null;
    startedAt?: Date;
    endedAt?: Date | null;
    startTransactionHash?: string;
    endTransactionHash?: string | null;
    startBlockNumber?: string;
    endBlockNumber?: string | null;
    createdAt: Date;
    totalYield?: string;
    treasuryFee?: string;
    chain: Chain;
  }
  
  export interface RawEvent {
    user: string; // address from
    name: string  // event name
    amount?: string; // 
    cycleId: string; // 
    hash: string; // transaction hash
    status: string; // transaction status
    address: string; // event address
    timestamp: Date;
    chain: Chain;
  }

  // EVM specific types for additional fields
  export interface EVMUserDeposit extends UserDeposit {
    usdcBorrowed?: string;
    cycleEndTime?: string;
    depositIndex?: string;
  }

  export interface EVMUserWithdrawal extends UserWithdrawal {
    depositIndex: string;
  }

  export interface EVMCollateralWithdrawal {
    depositIndex: string;
    wbtcAmount: string;
    transactionHash: string;
    blockNumber: string;
    timestamp: Date;
    chain: Chain;
  }

  export interface EVMUser extends Omit<User, 'deposits' | 'withdrawalRequests'> {
    deposits: EVMUserDeposit[];
    withdrawalRequests: EVMUserWithdrawal[];
    collateralWithdrawals: EVMCollateralWithdrawal[];
  }