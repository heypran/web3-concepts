"use client"
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, Plus, Settings, Hash, Clock, Database, Shield, Zap, ChevronRight, Eye, RefreshCw, Fuel, GitBranch, CheckCircle, XCircle, Layers, Binary, FileText, Lock } from 'lucide-react';



// Main Block Simulator Component
const BlockSimulator = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [currentSlot, setCurrentSlot] = useState(1);
  const [pendingTransactions, setPendingTransactions] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [selectedValidator, setSelectedValidator] = useState(null);
  const [isCreatingBlock, setIsCreatingBlock] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [selectedBlock, setSelectedBlock] = useState(null);
  const [slotProgress, setSlotProgress] = useState(0);
  
  // Configuration
  const [config, setConfig] = useState({
    slotDuration: 12, // seconds
    txGenerationRate: 2, // seconds
    blockGasLimit: 30000000, // 30M gas
    targetGasLimit: 15000000, // 15M gas target
    validatorCount: 10,
    autoGenerateTx: true,
    minGasPrice: 7, // Gwei
    maxGasPrice: 50 // Gwei
  });

  // Use refs to avoid stale closures
  const animationFrameRef = useRef();
  const slotStartTimeRef = useRef(Date.now());
  const lastTxGenerationRef = useRef(Date.now());

  // Validators pool (memoized to avoid recreation)
  const validators = React.useMemo(() => 
    Array.from({ length: config.validatorCount }, (_, i) => ({
      id: i,
      stake: 32,
      address: `0x${Math.random().toString(16).substr(2, 8)}...`,
      color: `hsl(${(i * 360) / config.validatorCount}, 70%, 50%)`
    })), [config.validatorCount]
  );

  // Generate random transaction with gas calculations
  const generateTransaction = useCallback(() => {
    const isComplexTx = Math.random() > 0.7;
    const baseGas = 21000;
    const additionalGas = isComplexTx ? Math.floor(Math.random() * 200000) : Math.floor(Math.random() * 50000);
    
    return {
      id: Math.random().toString(36).substr(2, 9),
      from: `0x${Math.random().toString(16).substr(2, 6)}...`,
      to: `0x${Math.random().toString(16).substr(2, 6)}...`,
      value: (Math.random() * 10).toFixed(3),
      gasLimit: baseGas + additionalGas,
      gasPrice: Math.floor(config.minGasPrice + Math.random() * (config.maxGasPrice - config.minGasPrice)),
      type: isComplexTx ? 'Contract' : 'Transfer',
      timestamp: Date.now()
    };
  }, [config.minGasPrice, config.maxGasPrice]);

  // Initialize with some transactions
  useEffect(() => {
    const initialTxs = Array.from({ length: 8 }, () => generateTransaction());
    setPendingTransactions(initialTxs);
  }, []);

  // Add manual transaction
  const addManualTransaction = () => {
    const newTx = generateTransaction();
    setPendingTransactions(prev => [...prev, newTx]);
  };

  // Create a new block with gas-based transaction selection
  const createBlock = useCallback((txPool, validator, slot, previousBlocks) => {
    if (!txPool || txPool.length === 0) return null;
    
    // Sort transactions by gas price (higher price = higher priority)
    const sortedTxs = [...txPool].sort((a, b) => b.gasPrice - a.gasPrice);
    
    const txsToInclude = [];
    let totalGasUsed = 0;
    
    // Pack transactions until we hit the gas limit
    for (const tx of sortedTxs) {
      if (totalGasUsed + tx.gasLimit <= config.blockGasLimit) {
        txsToInclude.push(tx);
        totalGasUsed += tx.gasLimit;
        
        // Stop if we've reached the target gas limit (but could continue to max)
        if (totalGasUsed >= config.targetGasLimit && Math.random() > 0.5) {
          break;
        }
      }
    }
    
    if (txsToInclude.length === 0) return null;
    
    const parentBlock = previousBlocks[previousBlocks.length - 1];
    const blockNumber = parentBlock ? parentBlock.number + 1 : 1;
    
    return {
      number: blockNumber,
      slot: slot,
      parentHash: parentBlock ? parentBlock.hash : '0x0000...0000',
      hash: `0x${Math.random().toString(16).substr(2, 16)}...`,
      proposer: validator,
      transactions: txsToInclude,
      gasUsed: totalGasUsed,
      gasLimit: config.blockGasLimit,
      timestamp: Date.now(),
      stateRoot: `0x${Math.random().toString(16).substr(2, 16)}...`,
      receiptsRoot: `0x${Math.random().toString(16).substr(2, 16)}...`,
      baseFeePerGas: Math.floor(config.minGasPrice + (totalGasUsed / config.targetGasLimit) * 5),
      totalValue: txsToInclude.reduce((sum, tx) => sum + parseFloat(tx.value), 0)
    };
  }, [config.blockGasLimit, config.targetGasLimit, config.minGasPrice]);

  // Process slot completion
  const processSlot = useCallback(() => {
    // Select random validator
    const validator = validators[Math.floor(Math.random() * validators.length)];
    setSelectedValidator(validator);
    setIsCreatingBlock(true);
    
    // Create block after animation delay
    setTimeout(() => {
      setPendingTransactions(currentTxs => {
        setBlocks(currentBlocks => {
          const newBlock = createBlock(currentTxs, validator, currentSlot, currentBlocks);
          
          if (newBlock) {
            // Remove included transactions from pool
            const includedIds = new Set(newBlock.transactions.map(tx => tx.id));
            setPendingTransactions(prev => prev.filter(tx => !includedIds.has(tx.id)));
            
            // Add new block (keep last 5)
            return [...currentBlocks.slice(-4), newBlock];
          }
          return currentBlocks;
        });
        return currentTxs;
      });
      
      setIsCreatingBlock(false);
      setSelectedValidator(null);
    }, 2000);
    
    // Increment slot
    setCurrentSlot(prev => prev + 1);
    slotStartTimeRef.current = Date.now();
  }, [validators, createBlock, currentSlot]);

  // Main animation loop
  useEffect(() => {
    if (!isRunning) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      return;
    }

    let lastSlotProcess = Date.now();
    slotStartTimeRef.current = Date.now();
    lastTxGenerationRef.current = Date.now();
    
    const animate = () => {
      const now = Date.now();
      
      // Update slot progress
      const slotElapsed = now - slotStartTimeRef.current;
      const progress = Math.min((slotElapsed / (config.slotDuration * 1000)) * 100, 100);
      setSlotProgress(progress);
      
      // Process slot when time is up
      if (slotElapsed >= config.slotDuration * 1000) {
        processSlot();
        slotStartTimeRef.current = now;
      }
      
      // Generate transactions
      if (config.autoGenerateTx && now - lastTxGenerationRef.current >= config.txGenerationRate * 1000) {
        setPendingTransactions(prev => {
          if (prev.length < 100) {
            return [...prev, generateTransaction()];
          }
          return prev;
        });
        lastTxGenerationRef.current = now;
      }
      
      animationFrameRef.current = requestAnimationFrame(animate);
    };
    
    // Start animation
    animationFrameRef.current = requestAnimationFrame(animate);
    
    // Process first slot immediately if we have transactions
    if (pendingTransactions.length > 0) {
      setTimeout(processSlot, 1000);
    }
    
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isRunning, config.slotDuration, config.txGenerationRate, config.autoGenerateTx, processSlot, generateTransaction]);

  // Reset simulation
  const resetSimulation = () => {
    setIsRunning(false);
    setCurrentSlot(1);
    setPendingTransactions(Array.from({ length: 8 }, () => generateTransaction()));
    setBlocks([]);
    setSelectedValidator(null);
    setIsCreatingBlock(false);
    setSlotProgress(0);
    
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
  };

  // Calculate metrics
  const totalPendingGas = pendingTransactions.reduce((sum, tx) => sum + tx.gasLimit, 0);
  const slotTimeRemaining = Math.max(0, Math.ceil(config.slotDuration * (1 - slotProgress / 100)));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
        <h2 className="text-2xl font-bold mb-2 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
          Block Creation Process
        </h2>
        <p className="text-gray-300">Interactive visualization of Ethereum's Proof-of-Stake block creation with gas-based transaction selection</p>
      </div>

      {/* Control Panel */}
      <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
        <div className="flex flex-wrap gap-4 items-center justify-between">
          <div className="flex gap-2">
            <button
              onClick={() => setIsRunning(!isRunning)}
              className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg hover:opacity-90 transition flex items-center gap-2"
            >
              {isRunning ? <Pause size={20} /> : <Play size={20} />}
              {isRunning ? 'Pause' : 'Start'}
            </button>
            <button
              onClick={addManualTransaction}
              className="px-4 py-2 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg hover:opacity-90 transition flex items-center gap-2"
            >
              <Plus size={20} />
              Add Tx
            </button>
            <button
              onClick={() => setShowConfig(!showConfig)}
              className="px-4 py-2 bg-white/20 rounded-lg hover:bg-white/30 transition flex items-center gap-2"
            >
              <Settings size={20} />
              Config
            </button>
            <button
              onClick={resetSimulation}
              className="px-4 py-2 bg-red-500/20 rounded-lg hover:bg-red-500/30 transition flex items-center gap-2"
            >
              <RefreshCw size={20} />
              Reset
            </button>
          </div>
          
          <div className="flex items-center gap-3 text-sm">
            <div className="flex items-center gap-1">
              <Clock size={16} className="text-blue-400" />
              <span>Slot #{currentSlot}</span>
            </div>
            <div className="flex items-center gap-1">
              <Database size={16} className="text-green-400" />
              <span>{blocks.length} blocks</span>
            </div>
            <div className="flex items-center gap-1">
              <Zap size={16} className="text-yellow-400" />
              <span>{pendingTransactions.length} txs</span>
            </div>
            <div className="flex items-center gap-1">
              <Fuel size={16} className="text-orange-400" />
              <span>{(totalPendingGas / 1000000).toFixed(1)}M gas</span>
            </div>
          </div>
        </div>

        {/* Slot Progress Bar */}
        <div className="mt-4">
          <div className="flex justify-between text-xs text-gray-400 mb-1">
            <span>
              Slot Progress
              {isCreatingBlock && <span className="ml-2 text-purple-400">⚡ Creating block...</span>}
            </span>
            <span>{slotTimeRemaining}s remaining</span>
          </div>
          <div className="h-3 bg-white/10 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-200"
              style={{ width: `${slotProgress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Configuration Panel */}
      {showConfig && (
        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
          <h3 className="font-semibold mb-3">Configuration</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-gray-400">Slot Duration (s)</span>
              <input
                type="number"
                value={config.slotDuration}
                onChange={(e) => setConfig({...config, slotDuration: Math.max(3, parseInt(e.target.value) || 12)})}
                min="3"
                max="30"
                className="px-2 py-1 bg-white/10 rounded border border-white/20 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-gray-400">Block Gas Limit</span>
              <select
                value={config.blockGasLimit}
                onChange={(e) => setConfig({...config, blockGasLimit: parseInt(e.target.value)})}
                className="px-2 py-1 bg-white/10 rounded border border-white/20 text-sm"
              >
                <option value="15000000">15M (low)</option>
                <option value="30000000">30M (standard)</option>
                <option value="45000000">45M (high)</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-gray-400">Target Gas</span>
              <select
                value={config.targetGasLimit}
                onChange={(e) => setConfig({...config, targetGasLimit: parseInt(e.target.value)})}
                className="px-2 py-1 bg-white/10 rounded border border-white/20 text-sm"
              >
                <option value="10000000">10M</option>
                <option value="15000000">15M</option>
                <option value="20000000">20M</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-gray-400">Tx Gen Rate (s)</span>
              <input
                type="number"
                value={config.txGenerationRate}
                onChange={(e) => setConfig({...config, txGenerationRate: Math.max(1, parseInt(e.target.value) || 2)})}
                min="1"
                max="10"
                className="px-2 py-1 bg-white/10 rounded border border-white/20 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-gray-400">Validators</span>
              <input
                type="number"
                value={config.validatorCount}
                onChange={(e) => setConfig({...config, validatorCount: Math.max(3, Math.min(20, parseInt(e.target.value) || 10))})}
                min="3"
                max="20"
                className="px-2 py-1 bg-white/10 rounded border border-white/20 text-sm"
              />
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={config.autoGenerateTx}
                onChange={(e) => setConfig({...config, autoGenerateTx: e.target.checked})}
                className="rounded"
              />
              <span className="text-sm">Auto Generate</span>
            </label>
          </div>
        </div>
      )}

      {/* Main Visualization */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Transaction Pool */}
        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Zap className="text-yellow-400" size={20} />
            Transaction Pool
          </h3>
          <div className="text-xs text-gray-400 mb-2">
            Sorted by gas price (high → low)
          </div>
          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            {pendingTransactions.length === 0 ? (
              <div className="text-center text-gray-400 py-8">
                <div>No pending transactions</div>
                <div className="text-xs mt-1">Add manually or enable auto-gen</div>
              </div>
            ) : (
              [...pendingTransactions]
                .sort((a, b) => b.gasPrice - a.gasPrice)
                .slice(0, 8)
                .map((tx) => (
                  <div
                    key={tx.id}
                    className={`p-2 bg-white/5 rounded border text-xs transition-all ${
                      isCreatingBlock ? 'border-green-400/50 bg-green-500/10' : 'border-yellow-500/30'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <span className="text-yellow-400 font-mono">#{tx.id}</span>
                      <span className="text-green-400">{tx.value} ETH</span>
                    </div>
                    <div className="text-gray-400 text-xs mt-1">
                      {tx.from} → {tx.to}
                    </div>
                    <div className="flex justify-between mt-1">
                      <span className="text-gray-500">
                        {(tx.gasLimit / 1000).toFixed(0)}k gas
                      </span>
                      <span className="text-purple-400">
                        {tx.gasPrice} Gwei
                      </span>
                      <span className={`px-1 rounded text-xs ${
                        tx.type === 'Contract' ? 'bg-blue-500/30' : 'bg-gray-500/30'
                      }`}>
                        {tx.type}
                      </span>
                    </div>
                  </div>
                ))
            )}
            {pendingTransactions.length > 8 && (
              <div className="text-center text-gray-400 text-sm py-2">
                +{pendingTransactions.length - 8} more...
              </div>
            )}
          </div>
        </div>

        {/* Validator Selection */}
        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Shield className="text-purple-400" size={20} />
            Validators
          </h3>
          
          <div className="grid grid-cols-5 gap-2 mb-4">
            {validators.map(v => (
              <div
                key={v.id}
                className={`p-2 rounded-lg border-2 transition-all ${
                  selectedValidator?.id === v.id
                    ? 'border-purple-400 bg-purple-500/30 scale-110'
                    : 'border-white/20 bg-white/5'
                }`}
              >
                <div className="text-xs text-center">V{v.id}</div>
                <div className="text-xs text-gray-400 text-center">32Ξ</div>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-lg border bg-white/5 border-white/20">
            <div className="text-sm font-semibold mb-2">Status</div>
            {!isRunning ? (
              <div className="text-sm text-gray-400">⏸ Simulation paused</div>
            ) : isCreatingBlock ? (
              <div className="space-y-1 text-xs">
                <div className="text-green-400">✓ Validator {selectedValidator?.id} selected</div>
                <div className="text-yellow-300">⚡ Creating block...</div>
                <div className="text-gray-400">Gas limit: {(config.blockGasLimit/1000000).toFixed(0)}M</div>
              </div>
            ) : (
              <div className="text-sm text-blue-400">
                ⏳ Next block in {slotTimeRemaining}s
              </div>
            )}
          </div>
        </div>

        {/* Blockchain */}
        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Hash className="text-blue-400" size={20} />
            Blockchain
          </h3>
          <div className="space-y-3 max-h-[450px] overflow-y-auto">
            {blocks.length === 0 ? (
              <div className="text-center text-gray-400 py-8">
                <Database size={32} className="mx-auto mb-2 opacity-50" />
                <div>No blocks yet</div>
                <div className="text-xs mt-1">Start simulation</div>
              </div>
            ) : (
              blocks.map((block, idx) => (
                <div key={block.number} className="relative">
                  {idx > 0 && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <ChevronRight className="rotate-90 text-blue-400" size={16} />
                    </div>
                  )}
                  <div
                    onClick={() => setSelectedBlock(block)}
                    className={`p-3 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-lg border border-blue-400/50 cursor-pointer hover:border-blue-400 transition-all ${
                      idx === blocks.length - 1 ? 'ring-2 ring-blue-400/30' : ''
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-bold text-blue-300">Block #{block.number}</span>
                      <Eye size={14} className="text-gray-400" />
                    </div>
                    <div className="space-y-1 text-xs">
                      <div className="text-gray-300">
                        Hash: {block.hash.substring(0, 10)}...
                      </div>
                      <div className="flex justify-between">
                        <span className="text-green-400">{block.transactions.length} txs</span>
                        <span className="text-orange-400">
                          {(block.gasUsed / 1000000).toFixed(1)}M gas
                        </span>
                      </div>
                      <div className="text-purple-400">
                        Validator {block.proposer?.id} • {block.totalValue.toFixed(2)} ETH
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Block Details Modal */}
      {selectedBlock && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50" 
          onClick={() => setSelectedBlock(null)}
        >
          <div 
            className="bg-slate-800 rounded-xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto" 
            onClick={e => e.stopPropagation()}
          >
            <h3 className="text-xl font-bold mb-4">Block #{selectedBlock.number}</h3>
            <div className="grid grid-cols-2 gap-3 text-sm mb-4">
              <div>Slot: {selectedBlock.slot}</div>
              <div>Proposer: V{selectedBlock.proposer?.id}</div>
              <div className="col-span-2">Hash: {selectedBlock.hash}</div>
              <div>Gas: {(selectedBlock.gasUsed/1000000).toFixed(2)}M / {(selectedBlock.gasLimit/1000000).toFixed(0)}M</div>
              <div>Base Fee: {selectedBlock.baseFeePerGas} Gwei</div>
            </div>
            
            <h4 className="font-semibold mb-2">Transactions ({selectedBlock.transactions.length})</h4>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {selectedBlock.transactions.map(tx => (
                <div key={tx.id} className="p-2 bg-white/5 rounded text-xs">
                  <div className="flex justify-between">
                    <span>#{tx.id}</span>
                    <span>{tx.value} ETH</span>
                  </div>
                  <div className="text-gray-400">{tx.from} → {tx.to}</div>
                </div>
              ))}
            </div>
            
            <button
              onClick={() => setSelectedBlock(null)}
              className="mt-4 px-4 py-2 bg-purple-500 rounded-lg hover:bg-purple-600 transition w-full"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Main App Component with Tabs
const EthereumBlockSimulator = () => {
  const [activeTab, setActiveTab] = useState('blocks');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white p-4">
      <div className="max-w-7xl mx-auto">
        {/* Main Header */}
        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20 mb-6">
          <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            Ethereum Blockchain Simulator
          </h1>
          <p className="text-gray-300">Interactive visualizations of core blockchain concepts</p>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-2 border border-white/20 mb-6">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('blocks')}
              className={`flex-1 px-4 py-2 rounded-lg transition flex items-center justify-center gap-2 ${
                activeTab === 'blocks'
                  ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                  : 'bg-white/10 hover:bg-white/20 text-gray-300'
              }`}
            >
              <Database size={20} />
              Block Creation
            </button>
            <button
              onClick={() => setActiveTab('merkle')}
              className={`flex-1 px-4 py-2 rounded-lg transition flex items-center justify-center gap-2 ${
                activeTab === 'merkle'
                  ? 'bg-gradient-to-r from-green-500 to-blue-500 text-white'
                  : 'bg-white/10 hover:bg-white/20 text-gray-300'
              }`}
            >
              <GitBranch size={20} />
              Merkle Trees
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <div>
          {activeTab === 'blocks' ? <BlockSimulator /> : <MerkleTreeSimulator />}
        </div>
      </div>
    </div>
  );
};

export default EthereumBlockSimulator;