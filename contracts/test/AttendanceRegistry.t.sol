// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {IAccessControl} from "@openzeppelin/contracts/access/IAccessControl.sol";
import {AttendanceRegistry} from "../src/AttendanceRegistry.sol";

contract AttendanceRegistryTest is Test {
    AttendanceRegistry internal registry;

    address internal admin = makeAddr("admin");
    address internal teacher = makeAddr("teacher");
    address internal otherTeacher = makeAddr("otherTeacher");
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");

    uint64 internal constant DAY = 1 days;
    string internal constant SUBJECT = "Data Structures";

    event AttendanceMarked(
        uint256 indexed sessionId,
        address indexed student,
        bool present,
        uint256 revision,
        address indexed markedBy
    );

    function setUp() public {
        registry = new AttendanceRegistry();
        registry.grantRole(registry.ADMIN_ROLE(), admin);

        vm.startPrank(admin);
        registry.addTeacher(teacher);
        registry.addTeacher(otherTeacher);
        registry.registerStudent(alice, "Alice Kumar", "BCS21-001");
        registry.registerStudent(bob, "Bob Sharma", "BCS21-002");
        vm.stopPrank();
    }

    // ------------------------------------------------------------------
    // Roles
    // ------------------------------------------------------------------

    function testDeployerHoldsDefaultAdmin() public view {
        assertTrue(registry.hasRole(bytes32(0), address(this)));
        assertTrue(registry.isAdmin(admin));
        assertTrue(registry.isTeacher(teacher));
        assertFalse(registry.isTeacher(alice));
    }

    function testAdminCanAddAndRemoveTeacher() public {
        address newTeacher = makeAddr("newTeacher");
        vm.prank(admin);
        registry.addTeacher(newTeacher);
        assertTrue(registry.isTeacher(newTeacher));

        vm.prank(admin);
        registry.removeTeacher(newTeacher);
        assertFalse(registry.isTeacher(newTeacher));
    }

    function testOnlyAdminCanAddTeacher() public {
        vm.expectRevert(
            abi.encodeWithSelector(
                IAccessControl.AccessControlUnauthorizedAccount.selector,
                teacher,
                registry.ADMIN_ROLE()
            )
        );
        vm.prank(teacher);
        registry.addTeacher(alice);
    }

    function testTeacherCannotRegisterStudent() public {
        address carol = makeAddr("carol");
        vm.expectRevert(
            abi.encodeWithSelector(
                IAccessControl.AccessControlUnauthorizedAccount.selector,
                teacher,
                registry.ADMIN_ROLE()
            )
        );
        vm.prank(teacher);
        registry.registerStudent(carol, "Carol", "BCS21-003");
    }

    function testStudentCannotOpenSession() public {
        vm.expectRevert(
            abi.encodeWithSelector(
                IAccessControl.AccessControlUnauthorizedAccount.selector,
                alice,
                registry.TEACHER_ROLE()
            )
        );
        vm.prank(alice);
        registry.openSession(SUBJECT, uint64(block.timestamp), 1);
    }

    // ------------------------------------------------------------------
    // Students
    // ------------------------------------------------------------------

    function testRegisterStudentStoresData() public view {
        AttendanceRegistry.Student memory s = registry.getStudent(alice);
        assertTrue(s.registered);
        assertTrue(s.active);
        assertEq(s.name, "Alice Kumar");
        assertEq(s.rollNo, "BCS21-001");
        assertEq(registry.studentCount(), 2);
        assertEq(registry.studentAt(0), alice);
    }

    function testRegisterSameStudentTwiceReverts() public {
        vm.prank(admin);
        vm.expectRevert(AttendanceRegistry.AlreadyRegistered.selector);
        registry.registerStudent(alice, "Alice Again", "BCS21-001");
    }

    function testRegisterStudentWithEmptyNameReverts() public {
        vm.prank(admin);
        vm.expectRevert(AttendanceRegistry.EmptyField.selector);
        registry.registerStudent(makeAddr("x"), "", "BCS21-009");
    }

    function testRegisterManyStudents() public {
        address[] memory who = new address[](2);
        string[] memory names = new string[](2);
        string[] memory rolls = new string[](2);

        who[0] = makeAddr("dave");
        names[0] = "Dave Rao";
        rolls[0] = "BCS21-004";
        who[1] = makeAddr("erin");
        names[1] = "Erin Das";
        rolls[1] = "BCS21-005";

        vm.prank(admin);
        registry.registerStudents(who, names, rolls);

        assertEq(registry.studentCount(), 4);
        assertEq(registry.getStudent(who[1]).name, "Erin Das");
    }

    function testAdminCanUpdateStudent() public {
        vm.prank(admin);
        registry.updateStudent(alice, "Alice K.", "BCS21-001A");

        AttendanceRegistry.Student memory s = registry.getStudent(alice);
        assertEq(s.name, "Alice K.");
        assertEq(s.rollNo, "BCS21-001A");
    }

    function testInactiveStudentCannotBeMarked() public {
        vm.prank(admin);
        registry.setStudentActive(bob, false);

        uint256 sessionId = _openSession(SUBJECT, 1);

        vm.prank(teacher);
        vm.expectRevert(AttendanceRegistry.StudentNotRegistered.selector);
        registry.markAttendance(sessionId, bob, true);
    }

    function testUnregisteredStudentCannotBeMarked() public {
        uint256 sessionId = _openSession(SUBJECT, 1);

        vm.prank(teacher);
        vm.expectRevert(AttendanceRegistry.StudentNotRegistered.selector);
        registry.markAttendance(sessionId, makeAddr("ghost"), true);
    }

    function testStudentPages() public {
        (address[] memory addresses, AttendanceRegistry.Student[] memory records) =
            registry.getStudents(0, 10);
        assertEq(addresses.length, 2);
        assertEq(records[0].rollNo, "BCS21-001");

        (address[] memory empty,) = registry.getStudents(5, 10);
        assertEq(empty.length, 0);
    }

    // ------------------------------------------------------------------
    // Sessions
    // ------------------------------------------------------------------

    function testOpenSessionStoresData() public {
        uint64 date = uint64(block.timestamp);
        vm.prank(teacher);
        uint256 sessionId = registry.openSession(SUBJECT, date, 2);

        AttendanceRegistry.Session memory s = registry.getSession(sessionId);
        assertEq(s.subject, SUBJECT);
        assertEq(s.date, date);
        assertEq(s.slot, 2);
        assertEq(s.teacher, teacher);
        assertTrue(s.open);
        assertEq(registry.sessionCount(), 1);
    }

    function testDuplicateSessionReverts() public {
        uint64 date = uint64(block.timestamp);
        vm.startPrank(teacher);
        registry.openSession(SUBJECT, date, 1);
        vm.expectRevert(AttendanceRegistry.DuplicateSession.selector);
        registry.openSession(SUBJECT, date, 1);
        vm.stopPrank();
    }

    function testDifferentSlotIsAllowed() public {
        uint64 date = uint64(block.timestamp);
        vm.startPrank(teacher);
        registry.openSession(SUBJECT, date, 1);
        registry.openSession(SUBJECT, date, 2);
        vm.stopPrank();
        assertEq(registry.sessionCount(), 2);
    }

    function testOpenSessionWithEmptySubjectReverts() public {
        vm.prank(teacher);
        vm.expectRevert(AttendanceRegistry.EmptyField.selector);
        registry.openSession("", uint64(block.timestamp), 1);
    }

    function testUnknownSessionReverts() public {
        vm.expectRevert(AttendanceRegistry.UnknownSession.selector);
        registry.getSession(0);
    }

    function testSessionPagination() public {
        uint64 date = uint64(block.timestamp);
        vm.startPrank(teacher);
        registry.openSession("A", date, 1);
        registry.openSession("B", date, 1);
        registry.openSession("C", date, 1);
        vm.stopPrank();

        AttendanceRegistry.Session[] memory page = registry.getSessions(1, 5);
        assertEq(page.length, 2);
        assertEq(page[0].subject, "B");
    }

    // ------------------------------------------------------------------
    // Attendance
    // ------------------------------------------------------------------

    function testMarkAttendance() public {
        uint256 sessionId = _openSession(SUBJECT, 1);

        vm.expectEmit(true, true, false, true, address(registry));
        emit AttendanceMarked(sessionId, alice, true, 1, teacher);

        vm.prank(teacher);
        registry.markAttendance(sessionId, alice, true);

        (bool marked, bool present) = registry.getMark(sessionId, alice);
        assertTrue(marked);
        assertTrue(present);

        AttendanceRegistry.Session memory s = registry.getSession(sessionId);
        assertEq(s.presentCount, 1);
        assertEq(s.absentCount, 0);

        address[] memory markedStudents = registry.sessionStudents(sessionId);
        assertEq(markedStudents.length, 1);
        assertEq(markedStudents[0], alice);
    }

    function testAbsentCounts() public {
        uint256 sessionId = _openSession(SUBJECT, 1);
        vm.prank(teacher);
        registry.markAttendance(sessionId, bob, false);

        AttendanceRegistry.Session memory s = registry.getSession(sessionId);
        assertEq(s.presentCount, 0);
        assertEq(s.absentCount, 1);

        (uint32 present, uint32 marked) = registry.studentStats(bob);
        assertEq(present, 0);
        assertEq(marked, 1);
    }

    function testMarkSameValueReverts() public {
        uint256 sessionId = _openSession(SUBJECT, 1);
        vm.startPrank(teacher);
        registry.markAttendance(sessionId, alice, true);
        vm.expectRevert(AttendanceRegistry.SameValue.selector);
        registry.markAttendance(sessionId, alice, true);
        vm.stopPrank();
    }

    function testEditKeepsHistory() public {
        uint256 sessionId = _openSession(SUBJECT, 1);

        vm.startPrank(teacher);
        registry.markAttendance(sessionId, alice, false);
        vm.warp(block.timestamp + 1 hours);
        registry.markAttendance(sessionId, alice, true);
        vm.stopPrank();

        AttendanceRegistry.Mark[] memory trail = registry.getTrail(sessionId, alice);
        assertEq(trail.length, 2);
        assertFalse(trail[0].present);
        assertTrue(trail[1].present);
        assertTrue(trail[1].timestamp > trail[0].timestamp);

        AttendanceRegistry.Session memory s = registry.getSession(sessionId);
        assertEq(s.presentCount, 1);
        assertEq(s.absentCount, 0);

        (bool marked, bool present) = registry.getMark(sessionId, alice);
        assertTrue(marked);
        assertTrue(present);
    }

    function testEditBackAndForthKeepsCountsCorrect() public {
        uint256 sessionId = _openSession(SUBJECT, 1);

        vm.startPrank(teacher);
        registry.markAttendance(sessionId, alice, true);
        registry.markAttendance(sessionId, alice, false);
        registry.markAttendance(sessionId, alice, true);
        vm.stopPrank();

        AttendanceRegistry.Session memory s = registry.getSession(sessionId);
        assertEq(s.presentCount, 1);
        assertEq(s.absentCount, 0);
        assertEq(registry.getTrail(sessionId, alice).length, 3);
    }

    function testMarkMany() public {
        uint256 sessionId = _openSession(SUBJECT, 1);
        address[] memory who = new address[](2);
        who[0] = alice;
        who[1] = bob;

        vm.prank(teacher);
        registry.markMany(sessionId, who, true);

        AttendanceRegistry.Session memory s = registry.getSession(sessionId);
        assertEq(s.presentCount, 2);
        assertEq(registry.sessionStudents(sessionId).length, 2);
    }

    function testMarkManySkipsUnchangedValues() public {
        uint256 sessionId = _openSession(SUBJECT, 1);
        address[] memory who = new address[](2);
        who[0] = alice;
        who[1] = bob;

        vm.startPrank(teacher);
        registry.markMany(sessionId, who, true);
        registry.markMany(sessionId, who, true);
        vm.stopPrank();

        assertEq(registry.getTrail(sessionId, alice).length, 1);
        AttendanceRegistry.Session memory s = registry.getSession(sessionId);
        assertEq(s.presentCount, 2);
    }

    function testMarkManyOnUnknownSessionReverts() public {
        address[] memory who = new address[](1);
        who[0] = alice;
        vm.prank(teacher);
        vm.expectRevert(AttendanceRegistry.UnknownSession.selector);
        registry.markMany(99, who, true);
    }

    function testLockedSessionRejectsMarks() public {
        uint256 sessionId = _openSession(SUBJECT, 1);

        vm.prank(teacher);
        registry.setSessionOpen(sessionId, false);

        vm.prank(teacher);
        vm.expectRevert(AttendanceRegistry.SessionLocked.selector);
        registry.markAttendance(sessionId, alice, true);
    }

    function testTeacherCanUnlock() public {
        uint256 sessionId = _openSession(SUBJECT, 1);
        vm.startPrank(teacher);
        registry.setSessionOpen(sessionId, false);
        registry.setSessionOpen(sessionId, true);
        registry.markAttendance(sessionId, alice, true);
        vm.stopPrank();
        assertTrue(registry.getSession(sessionId).open);
    }

    function testOtherTeacherCannotUnlock() public {
        uint256 sessionId = _openSession(SUBJECT, 1);
        vm.prank(teacher);
        registry.setSessionOpen(sessionId, false);

        vm.prank(otherTeacher);
        vm.expectRevert(AttendanceRegistry.NotSessionOwner.selector);
        registry.setSessionOpen(sessionId, true);
    }

    function testAdminCanUnlock() public {
        uint256 sessionId = _openSession(SUBJECT, 1);
        vm.prank(teacher);
        registry.setSessionOpen(sessionId, false);

        vm.prank(admin);
        registry.setSessionOpen(sessionId, true);
        assertTrue(registry.getSession(sessionId).open);
    }

    function testStudentStatsAcrossSessions() public {
        uint256[] memory ids = new uint256[](4);
        for (uint256 i = 0; i < 4; i++) {
            ids[i] = _openSession(SUBJECT, uint8(i + 1));
        }

        vm.startPrank(teacher);
        registry.markAttendance(ids[0], alice, true);
        registry.markAttendance(ids[1], alice, true);
        registry.markAttendance(ids[2], alice, true);
        registry.markAttendance(ids[3], alice, false);
        vm.stopPrank();

        (uint32 present, uint32 marked) = registry.studentStats(alice);
        assertEq(present, 3);
        assertEq(marked, 4);
    }

    function testTeacherListTracksAddAndRemove() public {
        address[] memory list = registry.getTeachers();
        assertEq(list.length, 2);

        address third = makeAddr("third");
        vm.prank(admin);
        registry.addTeacher(third);
        assertEq(registry.getTeachers().length, 3);

        vm.prank(admin);
        registry.addTeacher(third);
        assertEq(registry.getTeachers().length, 3, "duplicate add must not grow the list");

        vm.prank(admin);
        registry.removeTeacher(third);
        assertEq(registry.getTeachers().length, 2);
        assertFalse(registry.isTeacher(third));
    }

    function testMarkBatchSavesWholeClassInOneCall() public {
        uint256 sessionId = _openSession(SUBJECT, 1);

        address[] memory present = new address[](1);
        present[0] = alice;
        address[] memory absent = new address[](1);
        absent[0] = bob;

        vm.prank(teacher);
        registry.markBatch(sessionId, present, absent);

        AttendanceRegistry.Session memory s = registry.getSession(sessionId);
        assertEq(s.presentCount, 1);
        assertEq(s.absentCount, 1);
        assertEq(registry.sessionStudents(sessionId).length, 2);

        vm.prank(teacher);
        registry.markBatch(sessionId, present, absent);
        assertEq(registry.getTrail(sessionId, alice).length, 1, "unchanged values must be skipped");
    }

    function testMarkBatchRequiresTeacher() public {
        uint256 sessionId = _openSession(SUBJECT, 1);
        address[] memory present = new address[](1);
        present[0] = alice;
        address[] memory absent = new address[](0);

        vm.expectRevert(
            abi.encodeWithSelector(
                IAccessControl.AccessControlUnauthorizedAccount.selector,
                alice,
                registry.TEACHER_ROLE()
            )
        );
        vm.prank(alice);
        registry.markBatch(sessionId, present, absent);
    }

    function testOfficeCanCorrectAnyClass() public {
        uint256 sessionId = _openSession(SUBJECT, 1);

        vm.prank(teacher);
        registry.markAttendance(sessionId, alice, false);

        vm.prank(admin);
        registry.markAttendance(sessionId, alice, true);

        AttendanceRegistry.Mark[] memory trail = registry.getTrail(sessionId, alice);
        assertEq(trail.length, 2);
        assertFalse(trail[0].present);
        assertEq(trail[0].markedBy, teacher);
        assertTrue(trail[1].present);
        assertEq(trail[1].markedBy, admin);

        AttendanceRegistry.Session memory s = registry.getSession(sessionId);
        assertEq(s.presentCount, 1);
        assertEq(s.absentCount, 0);

        (uint32 present, uint32 marked) = registry.studentStats(alice);
        assertEq(present, 1);
        assertEq(marked, 1);
    }

    function testOtherTeacherStillCannotUnlock() public {
        uint256 sessionId = _openSession(SUBJECT, 1);

        vm.expectRevert(AttendanceRegistry.NotSessionOwner.selector);
        vm.prank(otherTeacher);
        registry.setSessionOpen(sessionId, false);
    }

    // ------------------------------------------------------------------
    // Self registration
    // ------------------------------------------------------------------

    function testStudentCanRequestRegistration() public {
        address carol = makeAddr("carol");

        vm.expectEmit(true, false, false, true, address(registry));
        emit AttendanceRegistry.RegistrationRequested(carol, "Carol Rao", "BCS21-003");

        vm.prank(carol);
        registry.requestRegistration("Carol Rao", "BCS21-003");

        AttendanceRegistry.RegistrationRequest memory request = registry.getRequest(carol);
        assertEq(request.name, "Carol Rao");
        assertEq(request.rollNo, "BCS21-003");
        assertEq(uint8(request.status), uint8(AttendanceRegistry.RequestStatus.Pending));
        assertEq(registry.pendingRequestCount(), 1);
    }

    function testRegistrationRequestDoesNotEnrol() public {
        address carol = makeAddr("carol");

        vm.prank(carol);
        registry.requestRegistration("Carol Rao", "BCS21-003");

        // The wallet can ask, but it cannot read a student record yet.
        assertFalse(registry.getStudent(carol).registered);
        assertEq(registry.studentCount(), 2);
    }

    function testAdminApprovesRequest() public {
        address carol = makeAddr("carol");

        vm.prank(carol);
        registry.requestRegistration("Carol Rao", "BCS21-003");

        vm.expectEmit(true, false, false, true, address(registry));
        emit AttendanceRegistry.RegistrationApproved(carol);

        vm.prank(admin);
        registry.approveRegistration(carol);

        AttendanceRegistry.Student memory student = registry.getStudent(carol);
        assertTrue(student.registered);
        assertTrue(student.active);
        assertEq(student.name, "Carol Rao");
        assertEq(student.rollNo, "BCS21-003");
        assertEq(registry.studentCount(), 3);
        assertEq(registry.pendingRequestCount(), 0);
        assertEq(
            uint8(registry.getRequest(carol).status),
            uint8(AttendanceRegistry.RequestStatus.Approved)
        );
    }

    function testAdminRejectsRequest() public {
        address carol = makeAddr("carol");

        vm.prank(carol);
        registry.requestRegistration("Carol Rao", "BCS21-003");

        vm.prank(admin);
        registry.rejectRegistration(carol);

        assertFalse(registry.getStudent(carol).registered);
        assertEq(registry.pendingRequestCount(), 0);
        assertEq(
            uint8(registry.getRequest(carol).status),
            uint8(AttendanceRegistry.RequestStatus.Rejected)
        );
    }

    function testRejectedStudentCanAskAgain() public {
        address carol = makeAddr("carol");

        vm.prank(carol);
        registry.requestRegistration("Carol Rao", "WRONG");

        vm.prank(admin);
        registry.rejectRegistration(carol);

        vm.prank(carol);
        registry.requestRegistration("Carol Rao", "BCS21-003");
        assertEq(registry.pendingRequestCount(), 1);

        vm.prank(admin);
        registry.approveRegistration(carol);
        assertEq(registry.getStudent(carol).rollNo, "BCS21-003");
    }

    function testRegisteredStudentCannotAskAgain() public {
        vm.expectRevert(AttendanceRegistry.AlreadyRegistered.selector);
        vm.prank(alice);
        registry.requestRegistration("Alice Kumar", "BCS21-001");
    }

    function testDoubleRequestIsRejected() public {
        address carol = makeAddr("carol");

        vm.prank(carol);
        registry.requestRegistration("Carol Rao", "BCS21-003");

        vm.expectRevert(AttendanceRegistry.AlreadyPending.selector);
        vm.prank(carol);
        registry.requestRegistration("Carol Rao", "BCS21-003");
    }

    function testEmptyRequestIsRejected() public {
        address carol = makeAddr("carol");

        vm.expectRevert(AttendanceRegistry.EmptyField.selector);
        vm.prank(carol);
        registry.requestRegistration("", "BCS21-003");
    }

    function testOnlyAdminCanApprove() public {
        address carol = makeAddr("carol");

        vm.prank(carol);
        registry.requestRegistration("Carol Rao", "BCS21-003");

        vm.expectRevert(
            abi.encodeWithSelector(
                IAccessControl.AccessControlUnauthorizedAccount.selector,
                teacher,
                registry.ADMIN_ROLE()
            )
        );
        vm.prank(teacher);
        registry.approveRegistration(carol);
    }

    function testApproveWithoutRequestReverts() public {
        vm.expectRevert(AttendanceRegistry.NoPendingRequest.selector);
        vm.prank(admin);
        registry.approveRegistration(makeAddr("ghost"));
    }

    function testAdminDirectAddClearsPendingRequest() public {
        address carol = makeAddr("carol");

        vm.prank(carol);
        registry.requestRegistration("Carol Rao", "BCS21-003");

        vm.prank(admin);
        registry.registerStudent(carol, "Carol Rao", "BCS21-003");

        assertEq(registry.pendingRequestCount(), 0);
        assertTrue(registry.getStudent(carol).registered);
    }

    function testPendingListKeepsOrderAfterRemoval() public {
        address carol = makeAddr("carol");
        address dave = makeAddr("dave");
        address erin = makeAddr("erin");

        vm.prank(carol);
        registry.requestRegistration("Carol Rao", "C-1");
        vm.prank(dave);
        registry.requestRegistration("Dave Nair", "D-1");
        vm.prank(erin);
        registry.requestRegistration("Erin Das", "E-1");

        vm.prank(admin);
        registry.rejectRegistration(dave);

        (address[] memory wallets,) = registry.getPendingRequests();
        assertEq(wallets.length, 2);
        assertEq(wallets[0], carol);
        assertEq(wallets[1], erin);
    }

    function testApprovedStudentCanBeMarked() public {
        address carol = makeAddr("carol");

        vm.prank(carol);
        registry.requestRegistration("Carol Rao", "BCS21-003");
        vm.prank(admin);
        registry.approveRegistration(carol);

        uint256 sessionId = _openSession(SUBJECT, 1);

        address[] memory present = new address[](1);
        present[0] = carol;

        vm.prank(teacher);
        registry.markBatch(sessionId, present, new address[](0));

        assertEq(registry.getStudent(carol).presentCount, 1);
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------
    function _openSession(string memory subject, uint8 slot) internal returns (uint256) {
        vm.prank(teacher);
        return registry.openSession(subject, uint64(block.timestamp), slot);
    }
}
