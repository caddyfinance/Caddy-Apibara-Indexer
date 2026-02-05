// lib/mongodb.ts
import { Collection, Db } from 'mongodb';
import { User, Cycle, RawEvent, UserDeposit, UserWithdrawal, UserYieldWithdrawal, Chain, EVMCollateralWithdrawal } from './starknet-types';

export class VaultDatabase {
  constructor(private db: Db) {
    // Create indexes when database is initialized
    this.createIndexes();
  }

  // Create necessary indexes for better performance
  private async createIndexes() {
    try {
      // User collection indexes
      await this.users.createIndex({ address: 1 });
      await this.users.createIndex({ chain: 1 });
      await this.users.createIndex({ address: 1, chain: 1 }, { unique: true });
      await this.users.createIndex({ lastActivity: -1 });
      await this.users.createIndex({ totalYieldWithdrawn: -1 });
      
      // Cycle collection indexes
      await this.cycles.createIndex({ cycleId: 1, chain: 1 }, { unique: true });
      await this.cycles.createIndex({ status: 1 });
      await this.cycles.createIndex({ chain: 1 });
      await this.cycles.createIndex({ createdAt: -1 });
      
      // Deposits collection indexes
      await this.deposits.createIndex({ user: 1 });
      await this.deposits.createIndex({ cycleId: 1 });
      await this.deposits.createIndex({ chain: 1 });
      await this.deposits.createIndex({ hash: 1 });
      await this.deposits.createIndex({ timestamp: -1 });
      
      // Withdrawal requests collection indexes
      await this.withdrawalRequests.createIndex({ user: 1 });
      await this.withdrawalRequests.createIndex({ cycleId: 1 });
      await this.withdrawalRequests.createIndex({ chain: 1 });
      await this.withdrawalRequests.createIndex({ hash: 1 });
      await this.withdrawalRequests.createIndex({ timestamp: -1 });

      // Yield withdrawals collection indexes
      await this.yieldWithdrawals.createIndex({ user: 1 });
      await this.yieldWithdrawals.createIndex({ cycleId: 1 });
      await this.yieldWithdrawals.createIndex({ chain: 1 });
      await this.yieldWithdrawals.createIndex({ hash: 1 });
      await this.yieldWithdrawals.createIndex({ timestamp: -1 });

      // Collateral withdrawals collection indexes
      await this.collateralWithdrawals.createIndex({ user: 1 });
      await this.collateralWithdrawals.createIndex({ depositIndex: 1 });
      await this.collateralWithdrawals.createIndex({ chain: 1 });
      await this.collateralWithdrawals.createIndex({ hash: 1 });
      await this.collateralWithdrawals.createIndex({ timestamp: -1 });
      
      console.log('Database indexes created successfully');
    } catch (error) {
      console.error('Error creating indexes:', error);
    }
  }

  // Collections with proper typing
  get users(): Collection<User> {
    return this.db.collection<User>('users');
  }

  get cycles(): Collection<Cycle> {
    return this.db.collection<Cycle>('cycles');
  }

  get deposits(): Collection<RawEvent> {
    return this.db.collection<RawEvent>('deposits');
  }

  get withdrawalRequests(): Collection<RawEvent> {
    return this.db.collection<RawEvent>('withdrawalRequests');
  }

  get yieldWithdrawals(): Collection<RawEvent> {
    return this.db.collection<RawEvent>('yieldWithdrawals');
  }

  get collateralWithdrawals(): Collection<RawEvent> {
    return this.db.collection<RawEvent>('collateralWithdrawals');
  }

  // Helper function to add two string numbers
  private addStringNumbers(a: string, b: string): string {
    return (BigInt(a) + BigInt(b)).toString();
  }

  // User operations - Updated to include chain
  async addUserDeposit(userAddress: string, deposit: UserDeposit, chain: Chain): Promise<void> {
    // First, try to find if user exists for this chain
    const existingUser = await this.users.findOne({ address: userAddress, chain });
    
    if (existingUser) {
      // User exists, just add the deposit
      await this.users.updateOne(
        { address: userAddress, chain },
        {
          $push: { deposits: deposit },
          $set: { lastActivity: new Date() }
        }
      );
    } else {
      // User doesn't exist, create new user with the deposit
      await this.users.insertOne({
        address: userAddress,
        deposits: [deposit],
        withdrawalRequests: [],
        yieldWithdrawals: [],
        totalYieldWithdrawn: '0',
        createdAt: new Date(),
        lastActivity: new Date(),
        chain
      });
    }
  }

  async addUserWithdrawal(userAddress: string, withdrawal: UserWithdrawal, chain: Chain): Promise<void> {
    // First, try to find if user exists for this chain
    const existingUser = await this.users.findOne({ address: userAddress, chain });
    
    if (existingUser) {
      // User exists, just add the withdrawal
      await this.users.updateOne(
        { address: userAddress, chain },
        {
          $push: { withdrawalRequests: withdrawal },
          $set: { lastActivity: new Date() }
        }
      );
    } else {
      // User doesn't exist, create new user with the withdrawal
      await this.users.insertOne({
        address: userAddress,
        deposits: [],
        withdrawalRequests: [withdrawal],
        yieldWithdrawals: [],
        totalYieldWithdrawn: '0',
        createdAt: new Date(),
        lastActivity: new Date(),
        chain
      });
    }
  }

  async addUserYieldWithdrawal(userAddress: string, yieldWithdrawal: UserYieldWithdrawal, chain: Chain): Promise<void> {
    // First, try to find if user exists for this chain
    const existingUser = await this.users.findOne({ address: userAddress, chain });
    
    if (existingUser) {
      // User exists, add the yield withdrawal and update total
      const newTotal = this.addStringNumbers(
        existingUser.totalYieldWithdrawn || '0', 
        yieldWithdrawal.amount
      );
      
      await this.users.updateOne(
        { address: userAddress, chain },
        {
          $push: { yieldWithdrawals: yieldWithdrawal },
          $set: { 
            totalYieldWithdrawn: newTotal,
            lastActivity: new Date() 
          }
        }
      );
    } else {
      // User doesn't exist, create new user with the yield withdrawal
      await this.users.insertOne({
        address: userAddress,
        deposits: [],
        withdrawalRequests: [],
        yieldWithdrawals: [yieldWithdrawal],
        totalYieldWithdrawn: yieldWithdrawal.amount,
        createdAt: new Date(),
        lastActivity: new Date(),
        chain
      });
    }
  }

  // Cycle operations - Updated to include chain
  async startCycle(cycleId: string, startTime: string, transactionHash: string, blockNumber: string, chain: Chain): Promise<void> {
    await this.cycles.updateOne(
      { cycleId, chain },
      {
        $setOnInsert: {
          cycleId,
          chain,
          createdAt: new Date()
        },
        $set: {
          status: 'started' as const,
          startTime,
          startedAt: new Date(),
          startTransactionHash: transactionHash,
          startBlockNumber: blockNumber,
          endTime: null,
          endedAt: null,
          endTransactionHash: null,
          endBlockNumber: null
        }
      },
      { upsert: true }
    );
  }

  async endCycle(cycleId: string, total_yield: string, treasury_fee: string, transactionHash: string, blockNumber: string, chain: Chain): Promise<void> {
    await this.cycles.updateOne(
      { cycleId, chain },
      {
        $set: {
          status: 'ended' as const,
          totalYield: total_yield,
          treasuryFee: treasury_fee,
          endedAt: new Date(),
          endTransactionHash: transactionHash,
          endBlockNumber: blockNumber
        }
      }
    );
  }

  // Raw event operations - Updated to include chain
  async saveDepositEvent(event: RawEvent): Promise<void> {
    await this.deposits.insertOne(event);
  }

  async saveWithdrawalEvent(event: Omit<RawEvent, 'amount'>): Promise<void> {
    await this.withdrawalRequests.insertOne(event as RawEvent);
  }

  async saveYieldWithdrawalEvent(event: RawEvent): Promise<void> {
    await this.yieldWithdrawals.insertOne(event);
  }

  async saveCollateralWithdrawalEvent(event: RawEvent): Promise<void> {
    await this.collateralWithdrawals.insertOne(event);
  }
}