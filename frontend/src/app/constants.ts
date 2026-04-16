export const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; // ADDRESS HERE

export const contractABI = [
  "function arbiter() view returns (address)",
  "function bountyCount() view returns (uint256)",
  "function freelancerReputation(address) view returns (uint256)", // NEW
  "function bounties(uint256) view returns (uint256 id, address client, address freelancer, uint256 amount, string title, string description, string workLink, uint8 status, uint256 deadline)", // NEW (added deadline)
  "function createBounty(string _title, string _description, uint256 _durationInDays) payable", // NEW (added duration)
  "function submitWork(uint256 _id, string _workLink)",
  "function approveWork(uint256 _id)",
  "function raiseDispute(uint256 _id)",
  "function resolveDispute(uint256 _id, bool _payFreelancer)",
  "function reclaimFunds(uint256 _id)", // NEW
  "event BountyCreated(uint256 id, address client, uint256 amount, uint256 deadline)",
  "event WorkSubmitted(uint256 id, address freelancer, string workLink)",
  "event WorkApproved(uint256 id, address freelancer, uint256 amount)",
  "event DisputeRaised(uint256 id)",
  "event DisputeResolved(uint256 id, bool paidToFreelancer)",
  "event FundsReclaimed(uint256 id, address client, uint256 amount)"
];