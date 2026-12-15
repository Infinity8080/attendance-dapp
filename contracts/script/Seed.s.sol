// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {AttendanceRegistry} from "../src/AttendanceRegistry.sol";

/// @notice Deploys the registry and fills it with demo data for the review.
/// @dev Uses the ten standard Anvil accounts.
contract Seed is Script {
    uint256 internal constant ADMIN_PK =
        0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80;
    uint256 internal constant TEACHER_1_PK =
        0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d;
    uint256 internal constant TEACHER_2_PK =
        0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a;
    uint256 internal constant STUDENT_1_PK =
        0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6;
    uint256 internal constant STUDENT_2_PK =
        0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a;
    uint256 internal constant STUDENT_3_PK =
        0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba;
    uint256 internal constant STUDENT_4_PK =
        0x92db14e403b83dfe3df233f83dfa3a0d7096f21ca9b0d6d6b8d88b2b4ec1564e;
    uint256 internal constant STUDENT_5_PK =
        0x4bbbf85ce3377467afe5d46f804f221813b2bb87f24d81f60f1fcdbf7cbf4356;
    uint256 internal constant STUDENT_6_PK =
        0xdbda1821b80551c9d65939329250298aa3472ba22feea921c0cf5d620ea67b97;
    uint256 internal constant STUDENT_7_PK =
        0x2a871d0798f97d79848a013d4936a73bf4cc922c825d33c1cf7073dff6d409c6;

    // Six wallets are enrolled at seed time. Account 9 stays free, so the demo can
    // show a student signing up and an admin approving that request.
    string[6] internal ENROLLED_NAMES = [
        "Aarav Mehta",
        "Isha Nair",
        "Rohan Verma",
        "Priya Desai",
        "Kabir Shah",
        "Ananya Rao"
    ];
    string[6] internal ENROLLED_ROLLS =
        ["BCS21-001", "BCS21-002", "BCS21-003", "BCS21-004", "BCS21-005", "BCS21-006"];

    string[3] internal SUBJECTS = ["Data Structures", "Operating Systems", "Database Systems"];

    function run() external returns (AttendanceRegistry registry) {
        vm.startBroadcast(ADMIN_PK);
        registry = new AttendanceRegistry();
        registry.addTeacher(vm.addr(TEACHER_1_PK));
        registry.addTeacher(vm.addr(TEACHER_2_PK));
        registry.registerStudents(enrolledAddresses(), stringArray(ENROLLED_NAMES), stringArray(ENROLLED_ROLLS));
        vm.stopBroadcast();

        console.log("Registry", address(registry));
        console.log("Students registered", registry.studentCount());

        _seedRequest(registry);
        _seedSessions(registry);
        _showCorrection(registry);

        writeDeployment(address(registry));
    }

    /// @notice Leaves one wallet waiting for approval, so the admin page has work to show.
    /// @dev The wallet is derived from a fixed number and funded from the admin account.
    function _seedRequest(AttendanceRegistry registry) internal {
        address waiting = vm.addr(0xBEEF);

        vm.startBroadcast(ADMIN_PK);
        payable(waiting).transfer(1 ether);
        vm.stopBroadcast();

        vm.startBroadcast(0xBEEF);
        registry.requestRegistration("Devika Menon", "BCS21-008");
        vm.stopBroadcast();

        console.log("Pending request from", waiting);
    }

    function _seedSessions(AttendanceRegistry registry) internal {
        uint64 midnight = uint64((block.timestamp / 1 days) * 1 days);
        uint256 sessionId;

        for (uint256 d = 0; d < 5; d++) {
            uint64 date = midnight - uint64((4 - d) * 1 days);
            uint256 teacherPk = d % 2 == 0 ? TEACHER_1_PK : TEACHER_2_PK;

            for (uint256 s = 0; s < 3; s++) {
                vm.startBroadcast(teacherPk);
                sessionId = registry.openSession(SUBJECTS[s], date, uint8(s + 1));
                _markSession(registry, sessionId);
                vm.stopBroadcast();
            }
        }

        console.log("Sessions opened", registry.sessionCount());
    }

    function _markSession(AttendanceRegistry registry, uint256 sessionId) internal {
        address[] memory all = enrolledAddresses();
        address[] memory present = new address[](all.length);
        address[] memory absent = new address[](all.length);
        uint256 presentCount;
        uint256 absentCount;

        for (uint256 i = 0; i < all.length; i++) {
            bool here = uint256(keccak256(abi.encode(sessionId, all[i]))) % 10 < 8;
            if (here) {
                present[presentCount++] = all[i];
            } else {
                absent[absentCount++] = all[i];
            }
        }

        address[] memory trimmedPresent = new address[](presentCount);
        for (uint256 i = 0; i < presentCount; i++) {
            trimmedPresent[i] = present[i];
        }
        address[] memory trimmedAbsent = new address[](absentCount);
        for (uint256 i = 0; i < absentCount; i++) {
            trimmedAbsent[i] = absent[i];
        }

        if (presentCount != 0) registry.markMany(sessionId, trimmedPresent, true);
        if (absentCount != 0) registry.markMany(sessionId, trimmedAbsent, false);
    }

    /// @notice Flips one record so the demo shows a correction with history.
    function _showCorrection(AttendanceRegistry registry) internal {
        address first = vm.addr(STUDENT_1_PK);

        for (uint256 id = 0; id < 3; id++) {
            (bool marked, bool present) = registry.getMark(id, first);
            if (!marked) continue;

            vm.startBroadcast(TEACHER_1_PK);
            registry.markAttendance(id, first, !present);
            vm.stopBroadcast();
            console.log("Correction written on session", id);
            return;
        }
    }

    function enrolledAddresses() internal view returns (address[] memory list) {
        list = new address[](6);
        list[0] = vm.addr(STUDENT_1_PK);
        list[1] = vm.addr(STUDENT_2_PK);
        list[2] = vm.addr(STUDENT_3_PK);
        list[3] = vm.addr(STUDENT_4_PK);
        list[4] = vm.addr(STUDENT_5_PK);
        list[5] = vm.addr(STUDENT_6_PK);
    }

    function stringArray(string[6] memory input) internal pure returns (string[] memory out) {
        out = new string[](input.length);
        for (uint256 i = 0; i < input.length; i++) {
            out[i] = input[i];
        }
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
