"use client";
import { useState, useEffect } from "react";
import { ethers } from "ethers";
import { contractAddress, contractABI } from "./constants";

export default function Home() {
  const [account, setAccount] = useState<string | null>(null);
  const [bounties, setBounties] = useState<any[]>([]);
  const [arbiter, setArbiter] = useState<string>("");
  const [isDarkTheme, setIsDarkTheme] = useState(true);

  // Form State (Added duration parameter)
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [duration, setDuration] = useState("7"); 
  const [isLoading, setIsLoading] = useState(false);

  const [workLink, setWorkLink] = useState("");
  const [activeBountyId, setActiveBountyId] = useState<number | null>(null);

  const connectWallet = async () => {
    if (typeof window !== "undefined" && typeof window.ethereum !== "undefined") {
      try {
        const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
        setAccount(accounts[0]);
      } catch (err) { console.error(err); }
    } else { alert("Please install MetaMask!"); }
  };

  const loadBounties = async () => {
    if (typeof window !== "undefined" && typeof window.ethereum !== "undefined") {
      try {
        const provider = new ethers.BrowserProvider(window.ethereum as any);
        const contract = new ethers.Contract(contractAddress, contractABI, provider);
        
        const arbiterAddress = await contract.arbiter();
        setArbiter(arbiterAddress.toLowerCase());

        const count = await contract.bountyCount();
        const bountyList = [];

        for (let i = 1; i <= Number(count); i++) {
          const b = await contract.bounties(i);
          
          // Fetch Reputation if a freelancer is assigned
          let rep = 0;
          if (b.freelancer !== "0x0000000000000000000000000000000000000000") {
            rep = Number(await contract.freelancerReputation(b.freelancer));
          }

          bountyList.push({
            id: Number(b.id),
            client: b.client,
            freelancer: b.freelancer,
            amount: ethers.formatEther(b.amount),
            title: b.title,
            description: b.description,
            workLink: b.workLink,
            status: Number(b.status),
            deadline: Number(b.deadline),
            reputation: rep // NEW: Inject reputation into bounty object
          });
        }
        setBounties(bountyList.reverse()); 
      } catch (err) { console.error(err); }
    }
  };

  useEffect(() => {
    const init = async () => {
      if (typeof window !== "undefined" && typeof window.ethereum !== "undefined") {
        const accounts = await window.ethereum.request({ method: "eth_accounts" });
        if (accounts.length > 0) setAccount(accounts[0]);
        loadBounties();
        window.ethereum.on('accountsChanged', (accounts: any) => setAccount(accounts[0]));
      }
    };
    init();
  }, []);

  const createBounty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || !amount || !duration) return alert("Fill all fields");
    setIsLoading(true);
    try {
      const provider = new ethers.BrowserProvider(window.ethereum as any);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(contractAddress, contractABI, signer);
      const value = ethers.parseEther(amount);
      
      // NEW: Send duration to smart contract
      const tx = await contract.createBounty(title, description, duration, { value });
      await tx.wait();
      setTitle(""); setDescription(""); setAmount(""); setDuration("7");
      loadBounties();
    } catch (err) { console.error(err); }
    setIsLoading(false);
  };

  const submitWork = async (id: number) => {
    if (!workLink) return alert("Please enter a link");
    try {
      const provider = new ethers.BrowserProvider(window.ethereum as any);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(contractAddress, contractABI, signer);
      const tx = await contract.submitWork(id, workLink);
      await tx.wait();
      setWorkLink(""); setActiveBountyId(null);
      loadBounties();
    } catch (err) { alert("Failed! Has the deadline passed?"); console.error(err); }
  };

  const approveWork = async (id: number) => {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum as any);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(contractAddress, contractABI, signer);
      const tx = await contract.approveWork(id);
      await tx.wait();
      loadBounties();
    } catch (err) { console.error(err); }
  };

  const raiseDispute = async (id: number) => {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum as any);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(contractAddress, contractABI, signer);
      const tx = await contract.raiseDispute(id);
      await tx.wait();
      loadBounties();
    } catch (err) { console.error(err); }
  };

  const resolveDispute = async (id: number, payFreelancer: boolean) => {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum as any);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(contractAddress, contractABI, signer);
      const tx = await contract.resolveDispute(id, payFreelancer);
      await tx.wait();
      loadBounties();
    } catch (err) { console.error(err); }
  };

  // NEW: Call the smart contract escaper
  const reclaimFunds = async (id: number) => {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum as any);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(contractAddress, contractABI, signer);
      const tx = await contract.reclaimFunds(id);
      await tx.wait();
      alert("Funds successfully reclaimed from Escrow!");
      loadBounties();
    } catch (err) { console.error(err); }
  };

  const getStatusDisplay = (status: number) => {
    const displays = [
      { text: "Open", style: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" },
      { text: "In Review", style: "bg-amber-500/10 text-amber-500 border-amber-500/20" },
      { text: "Completed", style: "bg-cyan-500/10 text-cyan-500 border-cyan-500/20" },
      { text: "Disputed", style: "bg-rose-500/10 text-rose-500 border-rose-500/20" },
      { text: "Cancelled", style: "bg-slate-500/10 text-slate-500 border-slate-500/20" }
    ];
    return displays[status];
  };

  const theme = {
    bg: isDarkTheme ? "bg-[#0a0f1c]" : "bg-gray-50",
    text: isDarkTheme ? "text-slate-300" : "text-gray-700",
    heading: isDarkTheme ? "text-white" : "text-gray-900",
    nav: isDarkTheme ? "bg-[#0a0f1c]/80 border-slate-800" : "bg-white/80 border-gray-200",
    card: isDarkTheme ? "bg-slate-900/50 border-slate-800" : "bg-white border-gray-200 shadow-sm",
    cardHover: isDarkTheme ? "hover:border-slate-600 hover:shadow-cyan-900/10" : "hover:border-blue-300 hover:shadow-blue-900/5",
    inputBg: isDarkTheme ? "bg-[#0a0f1c]" : "bg-gray-50",
    inputBorder: isDarkTheme ? "border-slate-700" : "border-gray-300",
    inputText: isDarkTheme ? "text-white" : "text-gray-900",
    innerBox: isDarkTheme ? "bg-[#0a0f1c] border-slate-800/50" : "bg-gray-50 border-gray-200",
  };

  return (
    <div className={`min-h-screen ${theme.bg} ${theme.text} font-sans selection:bg-cyan-500/30 transition-colors duration-300`}>
      <nav className={`relative z-10 sticky top-0 flex justify-between items-center px-8 py-5 backdrop-blur-md border-b transition-colors duration-300 ${theme.nav}`}>
        <h1 className="text-2xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-cyan-500 to-blue-500">NexusBounty</h1>
        <div className="flex gap-4 items-center">
          <button onClick={() => setIsDarkTheme(!isDarkTheme)} className={`p-2 rounded-full border transition-colors ${isDarkTheme ? 'bg-slate-800 border-slate-700 text-yellow-400' : 'bg-gray-100 border-gray-300 text-slate-700'}`}>
            {isDarkTheme ? '☀️' : '🌙'}
          </button>
          {account?.toLowerCase() === arbiter && <span className="px-4 py-1.5 bg-indigo-500/10 text-indigo-500 font-semibold text-xs tracking-wider rounded-full border border-indigo-500/30 uppercase">Platform Arbiter</span>}
          {account ? (
            <div className={`px-4 py-2 rounded-xl font-mono text-sm border shadow-inner transition-colors ${isDarkTheme ? 'bg-slate-800/80 text-cyan-400 border-slate-700' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
              {account.slice(0, 6)}...{account.slice(-4)}
            </div>
          ) : (
            <button onClick={connectWallet} className="px-6 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold rounded-xl shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_25px_rgba(6,182,212,0.5)]">Connect Wallet</button>
          )}
        </div>
      </nav>

      <main className="relative z-10 p-8 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 mt-4">
        
        {/* Post a Bounty Form */}
        <div className={`lg:col-span-4 backdrop-blur-sm p-6 rounded-3xl border h-fit transition-all duration-300 ${theme.card}`}>
          <h3 className={`text-xl font-bold mb-6 flex items-center gap-2 ${theme.heading}`}><span className="w-2 h-8 bg-cyan-500 rounded-full inline-block"></span> Initialize Bounty</h3>
          <form onSubmit={createBounty} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 opacity-70">Task Title</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={`w-full p-3 border rounded-xl focus:outline-none focus:border-cyan-500 ${theme.inputBg} ${theme.inputBorder} ${theme.inputText}`} placeholder="e.g. Build an API" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 opacity-70">Requirements</label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} className={`w-full p-3 border rounded-xl h-24 resize-none focus:outline-none focus:border-cyan-500 ${theme.inputBg} ${theme.inputBorder} ${theme.inputText}`} placeholder="Details..." />
            </div>
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2 opacity-70">Amount (ETH)</label>
                <div className="relative">
                  <input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className={`w-full p-3 pl-8 border rounded-xl focus:outline-none focus:border-cyan-500 ${theme.inputBg} ${theme.inputBorder} ${theme.inputText}`} placeholder="0.0" />
                  <span className="absolute left-3 top-3.5 opacity-60 font-bold">Ξ</span>
                </div>
              </div>
              <div className="w-28">
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2 opacity-70">Days</label>
                <input type="number" min="1" value={duration} onChange={(e) => setDuration(e.target.value)} className={`w-full p-3 border rounded-xl focus:outline-none focus:border-cyan-500 ${theme.inputBg} ${theme.inputBorder} ${theme.inputText}`} />
              </div>
            </div>
            <button type="submit" disabled={isLoading} className={`w-full py-3.5 font-bold rounded-xl border transition-all flex justify-center items-center ${isDarkTheme ? 'bg-slate-800 hover:bg-slate-700 text-cyan-400 border-slate-700' : 'bg-gray-100 hover:bg-gray-200 text-blue-600 border-gray-300'}`}>
              {isLoading ? "Broadcasting..." : "Lock Funds & Post"}
            </button>
          </form>
        </div>

        {/* Bounties List */}
        <div className="lg:col-span-8">
          <div className="flex justify-between items-end mb-6">
            <h3 className={`text-2xl font-bold ${theme.heading}`}>Active Contracts</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {bounties.map((bounty) => {
              const isClient = account?.toLowerCase() === bounty.client.toLowerCase();
              const isFreelancer = account?.toLowerCase() === bounty.freelancer.toLowerCase();
              const isArbiter = account?.toLowerCase() === arbiter;
              const statusStyle = getStatusDisplay(bounty.status);

              // Time-lock calculations
              const now = Math.floor(Date.now() / 1000);
              const isExpired = now > bounty.deadline;
              const daysLeft = Math.max(0, Math.ceil((bounty.deadline - now) / 86400));
              
              return (
                <div key={bounty.id} className={`group backdrop-blur-sm p-6 rounded-3xl border transition-all duration-300 hover:shadow-xl flex flex-col justify-between ${theme.card} ${theme.cardHover}`}>
                  <div>
                    <div className="flex justify-between items-start mb-4 gap-2">
                      <h4 className={`text-xl font-bold leading-tight ${theme.heading}`}>{bounty.title}</h4>
                      <span className={`px-3 py-1 text-[10px] font-bold rounded-full border uppercase tracking-wider whitespace-nowrap ${statusStyle.style}`}>{statusStyle.text}</span>
                    </div>
                    <p className="text-sm mb-6 line-clamp-3 opacity-70">{bounty.description}</p>
                  </div>
                  
                  <div>
                    <div className={`flex justify-between items-center mb-4 pb-4 border-b ${isDarkTheme ? 'border-slate-800' : 'border-gray-200'}`}>
                      <span className="font-mono text-xl font-bold text-cyan-500">{bounty.amount} <span className="text-sm opacity-80">ETH</span></span>
                      
                      <div className="text-right">
                        <div className="flex items-center justify-end gap-2 mb-1">
                          <span className="text-xs font-mono opacity-60">Client: {bounty.client.slice(0,6)}...</span>
                        </div>
                        {/* Status 0 Time-lock UI */}
                        {bounty.status === 0 && (
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md ${isExpired ? 'bg-rose-500/10 text-rose-500' : 'bg-slate-500/10 text-slate-500'}`}>
                            {isExpired ? "Time Expired" : `Expires in ${daysLeft} Days`}
                          </span>
                        )}
                        {/* Status > 0 Reputation UI */}
                        {bounty.status > 0 && bounty.freelancer !== "0x0000000000000000000000000000000000000000" && (
                           <span className="text-xs font-bold text-yellow-500 bg-yellow-500/10 px-2 py-1 rounded-md">
                             ⭐ {bounty.reputation} Completed
                           </span>
                        )}
                      </div>
                    </div>

                    {/* Actions Area */}
                    <div className={`p-4 rounded-2xl border transition-colors ${theme.innerBox}`}>
                      
                      {bounty.status === 0 && !isClient && !isExpired && (
                        <div className="flex flex-col gap-3">
                          <input type="text" placeholder="https://github.com/..." className={`w-full p-2.5 border rounded-xl text-sm focus:outline-none focus:border-cyan-500 transition-colors ${theme.inputBg} ${theme.inputBorder} ${theme.inputText}`} onChange={(e) => {setWorkLink(e.target.value); setActiveBountyId(bounty.id);}} />
                          <button onClick={() => submitWork(bounty.id)} className="w-full py-2.5 bg-emerald-500/10 text-emerald-500 font-bold text-sm rounded-xl border border-emerald-500/20">Submit Solution</button>
                        </div>
                      )}
                      
                      {bounty.status === 0 && !isClient && isExpired && <p className="text-sm text-rose-500 text-center py-2 font-bold">Deadline Passed</p>}
                      {bounty.status === 0 && isClient && !isExpired && <p className="text-sm opacity-60 text-center py-2">Awaiting developers...</p>}
                      
                      {/* NEW: Client Escape Hatch Button */}
                      {bounty.status === 0 && isClient && isExpired && (
                        <button onClick={() => reclaimFunds(bounty.id)} className="w-full py-2.5 bg-rose-500 text-white font-bold text-sm rounded-xl hover:bg-rose-600 transition-colors shadow-lg shadow-rose-500/20">
                          Reclaim Locked Funds
                        </button>
                      )}

                      {bounty.status === 1 && (
                        <div className="space-y-4">
                          <a href={bounty.workLink} target="_blank" className="block text-xs font-mono text-cyan-500 truncate hover:text-cyan-400 bg-cyan-500/5 p-2 rounded-lg border border-cyan-500/10">🔗 {bounty.workLink}</a>
                          <div className="flex gap-2">
                            {isClient && <button onClick={() => approveWork(bounty.id)} className="flex-1 py-2 bg-emerald-500/10 text-emerald-500 font-bold text-xs rounded-xl border border-emerald-500/20">Approve & +1 Rep</button>}
                            {(isClient || isFreelancer) && <button onClick={() => raiseDispute(bounty.id)} className="flex-1 py-2 bg-rose-500/10 text-rose-500 font-bold text-xs rounded-xl border border-rose-500/20">Dispute</button>}
                          </div>
                        </div>
                      )}

                      {bounty.status === 3 && (
                        <div>
                          {isArbiter ? (
                            <div className="flex gap-2">
                              <button onClick={() => resolveDispute(bounty.id, true)} className="flex-1 py-2 bg-indigo-500/10 text-indigo-500 font-bold text-xs rounded-xl border border-indigo-500/20">Force Pay Dev</button>
                              <button onClick={() => resolveDispute(bounty.id, false)} className="flex-1 py-2 bg-slate-700/50 text-slate-300 font-bold text-xs rounded-xl border border-slate-600">Refund Client</button>
                            </div>
                          ) : (
                            <p className="text-sm text-rose-500 text-center py-2 font-bold animate-pulse">Under Arbiter Review</p>
                          )}
                        </div>
                      )}

                      {(bounty.status === 2 || bounty.status === 4) && (
                        <div className={`py-2 text-center rounded-xl border ${bounty.status === 2 ? 'text-emerald-500 bg-emerald-500/5 border-emerald-500/10' : 'text-slate-500 bg-slate-500/5 border-slate-500/10'}`}>
                          <span className="text-sm font-bold tracking-wide">{bounty.status === 2 ? "Contract Settled" : "Contract Cancelled"}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}