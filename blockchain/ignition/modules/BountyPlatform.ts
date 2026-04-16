import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const BountyPlatformModule = buildModule("BountyPlatformModule", (m) => {
  // This tells Hardhat to deploy the contract named "BountyPlatform"
  const bountyPlatform = m.contract("BountyPlatform");

  return { bountyPlatform };
});

export default BountyPlatformModule;