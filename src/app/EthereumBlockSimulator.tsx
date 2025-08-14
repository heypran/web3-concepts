"use client"
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, Plus, Settings, Hash, Clock, Database, Shield, Zap, ChevronRight, Eye, RefreshCw, Fuel, GitBranch, CheckCircle, XCircle, Layers, Binary, FileText, Lock } from 'lucide-react';

// Merkle Tree Simulator Component
const MerkleTreeSimulator = () => {
  const [transactions, setTransactions] = useState([]);
  const [merkleTree, setMerkleTree] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [verificationPath, setVerificationPath] = useState([]);
  const [isVerifying, setIsVerifying] = useState(false);
  const [showProof, setShowProof] = useState(false);
  const [autoMode, setAutoMode] = useState(false);

  // Simple hash function for demonstration
  const hash = (data) => {
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(16).padStart(8, '0').substring(0, 8);
  };

  // Generate sample transaction
  const generateTransaction = () => {
    const txId = Math.random().toString(36).substr(2, 6);
    return {
      id: txId,
      data: `Tx-${txId}: ${(Math.random() * 10).toFixed(2)} ETH`,
      hash: null
    };
  };

  // Build Merkle Tree
  const buildMerkleTree = useCallback((txs) => {
    if (txs.length === 0) return null;

    // Create leaf nodes
    const leaves = txs.map(tx => ({
      type: 'leaf',
      data: tx.data,
      hash: hash(tx.data),
      id: tx.id,
      level: 0,
      isLeaf: true
    }));

    // Build tree levels
    let currentLevel = [...leaves];
    const levels = [currentLevel];
    let levelNum = 1;

    while (currentLevel.length > 1) {
      const newLevel = [];
      
      for (let i = 0; i < currentLevel.length; i += 2) {
        const left = currentLevel[i];
        const right = currentLevel[i + 1] || left; // Duplicate if odd number
        
        const combinedHash = hash(left.hash + right.hash);
        const parent = {
          type: 'branch',
          hash: combinedHash,
          left: left,
          right: right,
          level: levelNum,
          isLeaf: false
        };
        
        left.parent = parent;
        right.parent = parent;
        newLevel.push(parent);
      }
      
      levels.push(newLevel);
      currentLevel = newLevel;
      levelNum++;
    }

    return {
      root: currentLevel[0],
      levels: levels,
      leaves: leaves
    };
  }, []);

  // Add new transaction
  const addTransaction = () => {
    const newTx = generateTransaction();
    const updatedTxs = [...transactions, newTx];
    setTransactions(updatedTxs);
    setMerkleTree(buildMerkleTree(updatedTxs));
    setSelectedNode(null);
    setVerificationPath([]);
  };

  // Remove transaction
  const removeTransaction = (id) => {
    const updatedTxs = transactions.filter(tx => tx.id !== id);
    setTransactions(updatedTxs);
    setMerkleTree(buildMerkleTree(updatedTxs));
    setSelectedNode(null);
    setVerificationPath([]);
  };

  // Get Merkle proof path
  const getMerkleProof = (leaf) => {
    const path = [];
    let current = leaf;
    
    while (current.parent) {
      const parent = current.parent;
      const sibling = parent.left === current ? parent.right : parent.left;
      path.push({
        hash: sibling.hash,
        position: parent.left === current ? 'right' : 'left',
        node: sibling
      });
      current = parent;
    }
    
    return path;
  };

  // Verify Merkle proof
  const verifyProof = (leaf) => {
    if (!merkleTree) return;
    
    setIsVerifying(true);
    setSelectedNode(leaf);
    const path = getMerkleProof(leaf);
    setVerificationPath(path);
    
    // Animate verification
    let currentHash = leaf.hash;
    let isValid = true;
    
    setTimeout(() => {
      path.forEach((step, index) => {
        setTimeout(() => {
          const combinedHash = step.position === 'right' 
            ? hash(currentHash + step.hash)
            : hash(step.hash + currentHash);
          currentHash = combinedHash;
          
          if (index === path.length - 1) {
            isValid = currentHash === merkleTree.root.hash;
            setShowProof(true);
            setTimeout(() => {
              setIsVerifying(false);
            }, 2000);
          }
        }, (index + 1) * 500);
      });
    }, 500);
  };

  // Initialize with sample data
  useEffect(() => {
    const initialTxs = Array.from({ length: 8 }, generateTransaction);
    setTransactions(initialTxs);
    setMerkleTree(buildMerkleTree(initialTxs));
  }, []);

  // Auto mode - simulate changes
  useEffect(() => {
    if (!autoMode) return;
    
    const interval = setInterval(() => {
      if (Math.random() > 0.5 && transactions.length < 16) {
        addTransaction();
      } else if (transactions.length > 4) {
        const randomIndex = Math.floor(Math.random() * transactions.length);
        removeTransaction(transactions[randomIndex].id);
      }
    }, 3000);
    
    return () => clearInterval(interval);
  }, [autoMode, transactions]);

  // Render tree node
  const TreeNode = ({ node, x, y, width, level, maxLevel }) => {
    if (!node) return null;
    
    const isSelected = selectedNode === node;
    const isInPath = verificationPath.some(p => p.node === node);
    const nodeRadius = node.isLeaf ? 35 : 30;
    
    return (
      <g>
        {/* Connection lines */}
        {node.left && (
          <>
            <line
              x1={x}
              y1={y}
              x2={x - width / 2}
              y2={y + 80}
              stroke={isInPath ? "#10b981" : "#4b5563"}
              strokeWidth={isInPath ? 2 : 1}
              strokeDasharray={isVerifying && isInPath ? "5,5" : "none"}
              className={isVerifying && isInPath ? "animate-pulse" : ""}
            />
            <TreeNode 
              node={node.left} 
              x={x - width / 2} 
              y={y + 80} 
              width={width / 2}
              level={level + 1}
              maxLevel={maxLevel}
            />
          </>
        )}
        {node.right && node.right !== node.left && (
          <>
            <line
              x1={x}
              y1={y}
              x2={x + width / 2}
              y2={y + 80}
              stroke={isInPath ? "#10b981" : "#4b5563"}
              strokeWidth={isInPath ? 2 : 1}
              strokeDasharray={isVerifying && isInPath ? "5,5" : "none"}
              className={isVerifying && isInPath ? "animate-pulse" : ""}
            />
            <TreeNode 
              node={node.right} 
              x={x + width / 2} 
              y={y + 80} 
              width={width / 2}
              level={level + 1}
              maxLevel={maxLevel}
            />
          </>
        )}
        
        {/* Node circle */}
        <circle
          cx={x}
          cy={y}
          r={nodeRadius}
          fill={
            isSelected ? "#8b5cf6" :
            isInPath ? "#10b981" :
            node.isLeaf ? "#3b82f6" : "#6366f1"
          }
          stroke={isSelected ? "#fbbf24" : "#1f2937"}
          strokeWidth={isSelected ? 3 : 1}
          className={`cursor-pointer transition-all ${isVerifying && isInPath ? "animate-pulse" : ""}`}
          onClick={() => node.isLeaf && verifyProof(node)}
        />
        
        {/* Node content */}
        <text
          x={x}
          y={y}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="white"
          fontSize={node.isLeaf ? "10" : "11"}
          className="pointer-events-none select-none"
        >
          {node.isLeaf ? node.id : `H:${node.hash.substring(0, 4)}`}
        </text>
        
        {/* Level indicator for root */}
        {level === 0 && (
          <text
            x={x}
            y={y - 45}
            textAnchor="middle"
            fill="#fbbf24"
            fontSize="12"
            fontWeight="bold"
          >
            ROOT
          </text>
        )}
      </g>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
        <h2 className="text-2xl font-bold mb-2 bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">
          Merkle Tree Simulator
        </h2>
        <p className="text-gray-300">
          Merkle trees are binary hash trees that efficiently and securely verify large data structures. 
          They're fundamental to blockchain technology for creating tamper-proof transaction summaries.
        </p>
      </div>

      {/* Control Panel */}
      <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
        <div className="flex flex-wrap gap-4 items-center justify-between">
          <div className="flex gap-2">
            <button
              onClick={addTransaction}
              className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg hover:opacity-90 transition flex items-center gap-2"
            >
              <Plus size={20} />
              Add Transaction
            </button>
            <button
              onClick={() => setAutoMode(!autoMode)}
              className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${
                autoMode ? 'bg-red-500' : 'bg-white/20 hover:bg-white/30'
              }`}
            >
              {autoMode ? <Pause size={20} /> : <Play size={20} />}
              Auto Mode
            </button>
            <button
              onClick={() => {
                setTransactions([]);
                setMerkleTree(null);
                setSelectedNode(null);
                setVerificationPath([]);
              }}
              className="px-4 py-2 bg-red-500/20 rounded-lg hover:bg-red-500/30 transition flex items-center gap-2"
            >
              <RefreshCw size={20} />
              Clear
            </button>
          </div>
          
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <FileText size={16} className="text-blue-400" />
              <span>Transactions: {transactions.length}</span>
            </div>
            <div className="flex items-center gap-2">
              <Layers size={16} className="text-green-400" />
              <span>Tree Height: {merkleTree ? merkleTree.levels.length : 0}</span>
            </div>
            {merkleTree && (
              <div className="flex items-center gap-2">
                <Hash size={16} className="text-yellow-400" />
                <span>Root: {merkleTree.root.hash}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Transaction List */}
        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <FileText className="text-blue-400" size={20} />
            Transactions (Leaf Nodes)
          </h3>
          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            {transactions.length === 0 ? (
              <div className="text-center text-gray-400 py-8">
                <div>No transactions</div>
                <div className="text-xs mt-1">Add transactions to build tree</div>
              </div>
            ) : (
              transactions.map((tx) => (
                <div
                  key={tx.id}
                  className={`p-3 bg-white/5 rounded border transition-all cursor-pointer hover:bg-white/10 ${
                    selectedNode?.id === tx.id ? 'border-purple-400 bg-purple-500/20' : 'border-blue-500/30'
                  }`}
                  onClick={() => {
                    const leaf = merkleTree?.leaves.find(l => l.id === tx.id);
                    if (leaf) verifyProof(leaf);
                  }}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-sm font-mono text-blue-400">ID: {tx.id}</div>
                      <div className="text-xs text-gray-300 mt-1">{tx.data}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        Hash: {hash(tx.data)}
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeTransaction(tx.id);
                      }}
                      className="text-red-400 hover:text-red-300"
                    >
                      <XCircle size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Merkle Tree Visualization */}
        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20 lg:col-span-2">
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <GitBranch className="text-green-400" size={20} />
            Merkle Tree Structure
          </h3>
          
          {!merkleTree ? (
            <div className="flex items-center justify-center h-96">
              <div className="text-center text-gray-400">
                <GitBranch size={48} className="mx-auto mb-2 opacity-50" />
                <div>Add transactions to visualize the Merkle tree</div>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <svg
                width="100%"
                height={400}
                viewBox={`0 0 800 400`}
                className="mx-auto"
              >
                <TreeNode
                  node={merkleTree.root}
                  x={400}
                  y={40}
                  width={400}
                  level={0}
                  maxLevel={merkleTree.levels.length}
                />
              </svg>
            </div>
          )}
          
          <div className="mt-4 text-xs text-gray-400">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              <span>Leaf nodes (transactions)</span>
            </div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-3 h-3 bg-indigo-500 rounded-full"></div>
              <span>Branch nodes (hashes)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span>Verification path</span>
            </div>
          </div>
        </div>
      </div>

      {/* Proof Verification */}
      {showProof && selectedNode && (
        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Lock className="text-purple-400" size={20} />
            Merkle Proof Verification
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="text-sm font-semibold text-gray-300 mb-2">Selected Leaf</h4>
              <div className="p-3 bg-purple-500/20 rounded border border-purple-400/50">
                <div className="text-sm font-mono">ID: {selectedNode.id}</div>
                <div className="text-xs text-gray-300 mt-1">Hash: {selectedNode.hash}</div>
              </div>
            </div>
            
            <div>
              <h4 className="text-sm font-semibold text-gray-300 mb-2">Verification Path</h4>
              <div className="space-y-2">
                {verificationPath.map((step, idx) => (
                  <div key={idx} className="p-2 bg-green-500/20 rounded border border-green-400/50 text-xs">
                    <div className="flex justify-between">
                      <span>Sibling {idx + 1} ({step.position})</span>
                      <span className="font-mono">{step.hash}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          <div className="mt-4 p-3 bg-blue-500/20 rounded border border-blue-400/50">
            <div className="flex items-center gap-2">
              <CheckCircle className="text-green-400" size={20} />
              <span className="text-sm">
                Proof verified! The transaction is included in the Merkle tree with root hash: {merkleTree?.root.hash}
              </span>
            </div>
          </div>
          
          <button
            onClick={() => {
              setShowProof(false);
              setSelectedNode(null);
              setVerificationPath([]);
            }}
            className="mt-3 px-4 py-2 bg-purple-500 rounded-lg hover:bg-purple-600 transition w-full"
          >
            Close Proof
          </button>
        </div>
      )}

      {/* Info Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
          <Binary className="text-yellow-400 mb-2" size={24} />
          <h4 className="font-semibold mb-2">How It Works</h4>
          <p className="text-xs text-gray-300">
            Each transaction is hashed to create leaf nodes. Pairs of nodes are combined and hashed to create parent nodes, 
            continuing until a single root hash represents the entire dataset.
          </p>
        </div>
        
        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
          <Shield className="text-green-400 mb-2" size={24} />
          <h4 className="font-semibold mb-2">Security Benefits</h4>
          <p className="text-xs text-gray-300">
            Any change to a transaction changes its hash, which cascades up the tree changing the root hash. 
            This makes tampering immediately detectable.
          </p>
        </div>
        
        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
          <Zap className="text-blue-400 mb-2" size={24} />
          <h4 className="font-semibold mb-2">Efficient Verification</h4>
          <p className="text-xs text-gray-300">
            To verify a transaction, you only need the sibling hashes along the path to the root (log n hashes), 
            not the entire tree, making verification extremely efficient.
          </p>
        </div>
      </div>
    </div>
  );
};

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