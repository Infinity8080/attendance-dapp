// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {AttendanceRegistry} from "../src/AttendanceRegistry.sol";

/// @notice Deploys the registry and writes the address to deployments/<chainId>.json.
contract Deploy is Script {
    function run() external returns (AttendanceRegistry registry) {
        uint256 pk = vm.envOr(
            "PRIVATE_KEY",
            uint256(0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80)
        );

        vm.startBroadcast(pk);
        registry = new AttendanceRegistry();
        vm.stopBroadcast();

        console.log("AttendanceRegistry deployed at", address(registry));
        console.log("Admin address", vm.addr(pk));

        writeDeployment(address(registry));
    }

    function writeDeployment(address registry) internal {
        string memory json = string.concat(
            '{"address":"', vm.toString(registry), '","chainId":', vm.toString(block.chainid), "}"
        );
        string memory path =
            string.concat(vm.projectRoot(), "/deployments/", vm.toString(block.chainid), ".json");
        vm.writeFile(path, json);
        console.log("Deployment file", path);
    }
}
