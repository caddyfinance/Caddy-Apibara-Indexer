import { VaultDatabase } from './mongo-service';
import { UserDeposit, UserWithdrawal, UserYieldWithdrawal, Chain } from './starknet-types';

export class EventHandlers {
  constructor(private db: VaultDatabase, private chain: Chain) {}

  // Helper function to convert hex to decimal string
  private hexToDecimal(hex: string): string {
    if (hex.startsWith('0x')) {
      return BigInt(hex).toString();
    }
    return hex;
  }

  // Helper function to convert hex timestamp to unix timestamp string
  private hexToUnixTimestamp(hex: string): string {
    if (hex.startsWith('0x')) {
      return BigInt(hex).toString();
    }
    return hex;
  }

  async handleDeposit(
    user: string,
    amount: string,
    cycleId: string,
    transactionHash: string,
    blockNumber: bigint | undefined,
    eventAddress: string,
    transactionStatus: string,
    usdcBorrowed?: string,
    cycleEndTime?: string
  ): Promise<void> {
    const readableCycleId = this.hexToDecimal(cycleId);
    const readableAmount = this.hexToDecimal(amount);
    const readableUsdcBorrowed = usdcBorrowed ? this.hexToDecimal(usdcBorrowed) : undefined;
    const readableCycleEndTime = cycleEndTime ? this.hexToUnixTimestamp(cycleEndTime) : undefined;
    
    console.log("Deposit event:", { 
      user, 
      amount: readableAmount, 
      cycleId: readableCycleId, 
      chain: this.chain,
      usdcBorrowed: readableUsdcBorrowed,
      cycleEndTime: readableCycleEndTime
    });

    const blockNumberStr = blockNumber?.toString() || '0';

    // Save raw event
    await this.db.saveDepositEvent({
      user,
      name: "Deposited",
      amount: readableAmount,
      cycleId: readableCycleId,
      hash: transactionHash,
      status: transactionStatus,
      address: eventAddress,
      timestamp: new Date(),
      chain: this.chain,
    });

    // Update user collection
    const deposit: UserDeposit = {
      amount: readableAmount,
      cycleId: readableCycleId,
      transactionHash,
      blockNumber: blockNumberStr,
      timestamp: new Date(),
      chain: this.chain
    };

    await this.db.addUserDeposit(user, deposit, this.chain);
  }

  async handleWithdrawal(
    user: string,
    cycleId: string,
    transactionHash: string,
    blockNumber: bigint | undefined,
    eventAddress: string,
    transactionStatus: string,
    depositIndex?: string
  ): Promise<void> {
    const readableCycleId = this.hexToDecimal(cycleId);
    const readableDepositIndex = depositIndex ? this.hexToDecimal(depositIndex) : undefined;
    
    console.log("Withdrawal event:", { 
      user, 
      cycleId: readableCycleId, 
      chain: this.chain,
      depositIndex: readableDepositIndex
    });

    const blockNumberStr = blockNumber?.toString() || '0';

    // Save raw event
    await this.db.saveWithdrawalEvent({
      user,
      name: "WithdrawalRequested",
      cycleId: readableCycleId,
      hash: transactionHash,
      status: transactionStatus,
      address: eventAddress,
      timestamp: new Date(),
      chain: this.chain
    });

    // Update user collection
    const withdrawal: UserWithdrawal = {
      cycleId: readableCycleId,
      transactionHash,
      blockNumber: blockNumberStr,
      timestamp: new Date(),
      chain: this.chain
    };

    await this.db.addUserWithdrawal(user, withdrawal, this.chain);
  }

  async handleYieldWithdrawal(
    user: string,
    amount: string,
    cycleId: string,
    transactionHash: string,
    blockNumber: bigint | undefined,
    eventAddress: string,
    transactionStatus: string,
    depositIndex?: string
  ): Promise<void> {
    const readableCycleId = this.hexToDecimal(cycleId);
    const readableAmount = this.hexToDecimal(amount);
    const readableDepositIndex = depositIndex ? this.hexToDecimal(depositIndex) : undefined;
    
    console.log("Yield withdrawal event:", { 
      user, 
      amount: readableAmount, 
      cycleId: readableCycleId, 
      chain: this.chain,
      depositIndex: readableDepositIndex
    });

    const blockNumberStr = blockNumber?.toString() || '0';

    // Save raw event
    await this.db.saveYieldWithdrawalEvent({
      user,
      name: "YieldWithdrawn",
      amount: readableAmount,
      cycleId: readableCycleId,
      hash: transactionHash,
      status: transactionStatus,
      address: eventAddress,
      timestamp: new Date(),
      chain: this.chain,
    });

    // Update user collection
    const yieldWithdrawal: UserYieldWithdrawal = {
      amount: readableAmount,
      cycleId: readableCycleId,
      transactionHash,
      blockNumber: blockNumberStr,
      timestamp: new Date(),
      chain: this.chain
    };

    await this.db.addUserYieldWithdrawal(user, yieldWithdrawal, this.chain);
  }

  async handleCollateralWithdrawal(
    user: string,
    depositIndex: string,
    wbtcAmount: string,
    transactionHash: string,
    blockNumber: bigint | undefined,
    eventAddress: string,
    transactionStatus: string
  ): Promise<void> {
    const readableDepositIndex = this.hexToDecimal(depositIndex);
    const readableWbtcAmount = this.hexToDecimal(wbtcAmount);
    
    console.log("Collateral withdrawal event:", { 
      user, 
      depositIndex: readableDepositIndex, 
      wbtcAmount: readableWbtcAmount, 
      chain: this.chain
    });

    const blockNumberStr = blockNumber?.toString() || '0';

    // Save raw event
    await this.db.saveCollateralWithdrawalEvent({
      user,
      name: "CollateralWithdrawn",
      amount: readableWbtcAmount,
      cycleId: readableDepositIndex, // Using depositIndex as cycleId for this event type
      hash: transactionHash,
      status: transactionStatus,
      address: eventAddress,
      timestamp: new Date(),
      chain: this.chain,
    });
  }

  async handleCycleStart(
    cycleId: string,
    startTime: string,
    transactionHash: string,
    blockNumber: bigint | undefined,
    endTime?: string
  ): Promise<void> {
    const readableCycleId = this.hexToDecimal(cycleId);
    const readableStartTime = this.hexToUnixTimestamp(startTime);
    const readableEndTime = endTime ? this.hexToUnixTimestamp(endTime) : undefined;
    
    console.log("Cycle started:", { 
      cycleId: readableCycleId, 
      startTime: readableStartTime, 
      endTime: readableEndTime,
      chain: this.chain
    });

    await this.db.startCycle(
      readableCycleId,
      readableStartTime,
      transactionHash,
      blockNumber?.toString() || '0',
      this.chain
    );
  }

  async handleCycleEnd(
    cycleId: string,
    total_yield: string,
    treasury_fee: string,
    transactionHash: string,
    blockNumber: bigint | undefined,
    endTime?: string
  ): Promise<void> {
    const readableCycleId = this.hexToDecimal(cycleId);
    const readableTotalYield = this.hexToDecimal(total_yield);
    const readableTreasuryFee = treasury_fee ? this.hexToDecimal(treasury_fee) : '0';
    const readableEndTime = endTime ? this.hexToUnixTimestamp(endTime) : undefined;
    
    console.log("Cycle ended:", { 
      cycleId: readableCycleId, 
      total_yield: readableTotalYield, 
      treasury_fee: readableTreasuryFee,
      endTime: readableEndTime,
      chain: this.chain
    });

    await this.db.endCycle(
      readableCycleId,
      readableTotalYield,
      readableTreasuryFee,
      transactionHash,
      blockNumber?.toString() || '0',
      this.chain
    );
  }
}
