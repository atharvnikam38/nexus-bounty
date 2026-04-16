// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract BountyPlatform {
    address public arbiter; 

    enum BountyStatus { Open, InReview, Completed, Disputed, Cancelled }

    struct Bounty {
        uint256 id;
        address payable client;
        address payable freelancer;
        uint256 amount;
        string title;
        string description;
        string workLink;
        BountyStatus status;
        uint256 deadline; // NEW: Time-lock deadline
    }

    uint256 public bountyCount = 0;
    mapping(uint256 => Bounty) public bounties;
    
    // NEW: Track how many bounties a freelancer has successfully completed
    mapping(address => uint256) public freelancerReputation;

    event BountyCreated(uint256 id, address client, uint256 amount, uint256 deadline);
    event WorkSubmitted(uint256 id, address freelancer, string workLink);
    event WorkApproved(uint256 id, address freelancer, uint256 amount);
    event DisputeRaised(uint256 id);
    event DisputeResolved(uint256 id, bool paidToFreelancer);
    event FundsReclaimed(uint256 id, address client, uint256 amount); // NEW

    modifier onlyArbiter() { require(msg.sender == arbiter, "Only the arbiter can call this"); _; }
    modifier onlyClient(uint256 _id) { require(msg.sender == bounties[_id].client, "Only the client can call this"); _; }

    constructor() { arbiter = msg.sender; }

    // Updated: Now requires a duration for the time-lock
    function createBounty(string memory _title, string memory _description, uint256 _durationInDays) public payable {
        require(msg.value > 0, "Bounty amount must be greater than 0");
        require(_durationInDays > 0, "Duration must be at least 1 day");

        bountyCount++;
        bounties[bountyCount] = Bounty({
            id: bountyCount,
            client: payable(msg.sender),
            freelancer: payable(address(0)),
            amount: msg.value,
            title: _title,
            description: _description,
            workLink: "",
            status: BountyStatus.Open,
            deadline: block.timestamp + (_durationInDays * 1 days) // Calculates the exact second the bounty expires
        });

        emit BountyCreated(bountyCount, msg.sender, msg.value, bounties[bountyCount].deadline);
    }

    function submitWork(uint256 _id, string memory _workLink) public {
        Bounty storage bounty = bounties[_id];
        require(bounty.status == BountyStatus.Open, "Bounty is not open");
        require(msg.sender != bounty.client, "Client cannot submit work");
        require(block.timestamp <= bounty.deadline, "The deadline for this bounty has passed"); // NEW: Deadline check

        bounty.freelancer = payable(msg.sender);
        bounty.workLink = _workLink;
        bounty.status = BountyStatus.InReview;

        emit WorkSubmitted(_id, msg.sender, _workLink);
    }

    function approveWork(uint256 _id) public onlyClient(_id) {
        Bounty storage bounty = bounties[_id];
        require(bounty.status == BountyStatus.InReview, "Work is not in review");

        bounty.status = BountyStatus.Completed;
        freelancerReputation[bounty.freelancer] += 1; // NEW: Increase freelancer's 5-star reputation
        bounty.freelancer.transfer(bounty.amount);

        emit WorkApproved(_id, bounty.freelancer, bounty.amount);
    }

    function raiseDispute(uint256 _id) public {
        Bounty storage bounty = bounties[_id];
        require(bounty.status == BountyStatus.InReview, "Can only dispute while in review");
        require(msg.sender == bounty.client || msg.sender == bounty.freelancer, "Only involved parties can dispute");

        bounty.status = BountyStatus.Disputed;
        emit DisputeRaised(_id);
    }

    function resolveDispute(uint256 _id, bool _payFreelancer) public onlyArbiter {
        Bounty storage bounty = bounties[_id];
        require(bounty.status == BountyStatus.Disputed, "Bounty is not disputed");

        bounty.status = BountyStatus.Completed;

        if (_payFreelancer) {
            freelancerReputation[bounty.freelancer] += 1; // NEW: Reward reputation if Arbiter sides with freelancer
            bounty.freelancer.transfer(bounty.amount);
        } else {
            bounty.client.transfer(bounty.amount);
        }

        emit DisputeResolved(_id, _payFreelancer);
    }

    // NEW: The Escape Hatch. Let clients pull money back if no one does the work
    function reclaimFunds(uint256 _id) public onlyClient(_id) {
        Bounty storage bounty = bounties[_id];
        require(bounty.status == BountyStatus.Open, "Bounty is not open");
        require(block.timestamp > bounty.deadline, "Deadline has not passed yet");

        bounty.status = BountyStatus.Cancelled;
        bounty.client.transfer(bounty.amount);

        emit FundsReclaimed(_id, bounty.client, bounty.amount);
    }
}