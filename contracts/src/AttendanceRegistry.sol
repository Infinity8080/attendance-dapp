// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";

/// @title AttendanceRegistry
/// @author Attendance BlockChain project
/// @notice Stores student attendance on chain with a full edit history.
/// @dev The admin registers students and teachers. A teacher opens a session and
///      marks the class. Every change keeps the old value, so the record is auditable.
contract AttendanceRegistry is AccessControl {
    // ---------------------------------------------------------------------
    // Roles
    // ---------------------------------------------------------------------

    /// @notice The role that is allowed to register students and manage teachers.
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    /// @notice The role that is allowed to open sessions and mark attendance.
    bytes32 public constant TEACHER_ROLE = keccak256("TEACHER_ROLE");

    // ---------------------------------------------------------------------
    // Types
    // ---------------------------------------------------------------------

    /// @notice One student record.
    struct Student {
        string name;
        string rollNo;
        bool registered;
        bool active;
        uint32 presentCount;
        uint32 markedCount;
    }

    /// @notice One class session.
    struct Session {
        string subject;
        uint64 date;
        uint8 slot;
        address teacher;
        uint64 createdAt;
        bool open;
        uint32 presentCount;
        uint32 absentCount;
    }

    /// @notice One attendance change. The last entry of the trail is the current value.
    struct Mark {
        bool present;
        uint64 timestamp;
        address markedBy;
    }

    /// @notice Where a self-registration stands.
    enum RequestStatus {
        None,
        Pending,
        Approved,
        Rejected
    }

    /// @notice A student asking to join the register with their own wallet.
    struct RegistrationRequest {
        string name;
        string rollNo;
        uint64 requestedAt;
        RequestStatus status;
    }

    // ---------------------------------------------------------------------
    // Storage
    // ---------------------------------------------------------------------

    mapping(address => Student) private _students;
    address[] private _studentList;

    address[] private _teacherList;
    mapping(address => bool) private _teacherKnown;

    Session[] private _sessions;
    mapping(uint256 sessionId => mapping(address student => Mark[])) private _trails;
    mapping(uint256 sessionId => address[]) private _sessionStudents;
    mapping(bytes32 key => uint256 sessionId) private _sessionKey;

    mapping(address => RegistrationRequest) private _requests;
    address[] private _pendingList;
    mapping(address => uint256) private _pendingIndex; // 1-based position in _pendingList

    // ---------------------------------------------------------------------
    // Events
    // ---------------------------------------------------------------------

    event StudentRegistered(address indexed student, string name, string rollNo);
    event StudentUpdated(address indexed student, string name, string rollNo);
    event StudentStatusChanged(address indexed student, bool active);
    event RegistrationRequested(address indexed student, string name, string rollNo);
    event RegistrationApproved(address indexed student);
    event RegistrationRejected(address indexed student);
    event TeacherAdded(address indexed teacher);
    event TeacherRemoved(address indexed teacher);
    event SessionOpened(
        uint256 indexed sessionId, string subject, uint64 date, uint8 slot, address indexed teacher
    );
    event SessionLockChanged(uint256 indexed sessionId, bool open);
    event AttendanceMarked(
        uint256 indexed sessionId,
        address indexed student,
        bool present,
        uint256 revision,
        address indexed markedBy
    );

    // ---------------------------------------------------------------------
    // Errors
    // ---------------------------------------------------------------------

    error EmptyField();
    error AlreadyRegistered();
    error AlreadyPending();
    error NoPendingRequest();
    error StudentNotRegistered();
    error UnknownSession();
    error DuplicateSession();
    error SessionLocked();
    error NotSessionOwner();
    error SameValue();
    error InvalidRange();

    // ---------------------------------------------------------------------
    // Construction
    // ---------------------------------------------------------------------

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
    }

    // ---------------------------------------------------------------------
    // Student: self registration
    // ---------------------------------------------------------------------

    /// @notice A student asks the admin to enrol this wallet.
    /// @dev Anyone can call this. The admin must approve before the wallet is enrolled.
    ///      A rejected student may ask again with the same or a corrected name.
    function requestRegistration(string calldata name, string calldata rollNo) external {
        if (bytes(name).length == 0 || bytes(rollNo).length == 0) revert EmptyField();
        if (_students[msg.sender].registered) revert AlreadyRegistered();
        if (_requests[msg.sender].status == RequestStatus.Pending) revert AlreadyPending();

        _requests[msg.sender] = RegistrationRequest({
            name: name,
            rollNo: rollNo,
            requestedAt: uint64(block.timestamp),
            status: RequestStatus.Pending
        });
        _pendingList.push(msg.sender);
        _pendingIndex[msg.sender] = _pendingList.length;

        emit RegistrationRequested(msg.sender, name, rollNo);
    }

    /// @notice Approves a pending request and enrols the wallet.
    function approveRegistration(address student) external onlyRole(ADMIN_ROLE) {
        if (_requests[student].status != RequestStatus.Pending) revert NoPendingRequest();

        _registerStudent(student, _requests[student].name, _requests[student].rollNo);
        emit RegistrationApproved(student);
    }

    /// @notice Rejects a pending request. The student may ask again later.
    function rejectRegistration(address student) external onlyRole(ADMIN_ROLE) {
        if (_requests[student].status != RequestStatus.Pending) revert NoPendingRequest();

        _requests[student].status = RequestStatus.Rejected;
        _removePending(student);

        emit RegistrationRejected(student);
    }

    /// @notice Returns the request of one wallet. Status is None when it never asked.
    function getRequest(address student) external view returns (RegistrationRequest memory) {
        return _requests[student];
    }

    /// @notice Number of requests that wait for the admin.
    function pendingRequestCount() external view returns (uint256) {
        return _pendingList.length;
    }

    /// @notice Every request that waits for the admin, oldest first.
    function getPendingRequests()
        external
        view
        returns (address[] memory wallets, RegistrationRequest[] memory requests)
    {
        uint256 length = _pendingList.length;
        wallets = new address[](length);
        requests = new RegistrationRequest[](length);
        for (uint256 i = 0; i < length; i++) {
            address wallet = _pendingList[i];
            wallets[i] = wallet;
            requests[i] = _requests[wallet];
        }
    }

    // ---------------------------------------------------------------------
    // Admin: students
    // ---------------------------------------------------------------------

    /// @notice Adds one student.
    function registerStudent(address student, string calldata name, string calldata rollNo)
        external
        onlyRole(ADMIN_ROLE)
    {
        _registerStudent(student, name, rollNo);
    }

    /// @notice Adds many students in one transaction.
    function registerStudents(
        address[] calldata students,
        string[] calldata names,
        string[] calldata rollNos
    ) external onlyRole(ADMIN_ROLE) {
        if (students.length != names.length || students.length != rollNos.length) revert InvalidRange();
        for (uint256 i = 0; i < students.length; i++) {
            _registerStudent(students[i], names[i], rollNos[i]);
        }
    }

    /// @notice Updates the name and roll number of a registered student.
    function updateStudent(address student, string calldata name, string calldata rollNo)
        external
        onlyRole(ADMIN_ROLE)
    {
        Student storage s = _students[student];
        if (!s.registered) revert StudentNotRegistered();
        if (bytes(name).length == 0 || bytes(rollNo).length == 0) revert EmptyField();

        s.name = name;
        s.rollNo = rollNo;
        emit StudentUpdated(student, name, rollNo);
    }

    /// @notice Turns a student on or off. An inactive student cannot be marked.
    function setStudentActive(address student, bool active) external onlyRole(ADMIN_ROLE) {
        Student storage s = _students[student];
        if (!s.registered) revert StudentNotRegistered();
        s.active = active;
        emit StudentStatusChanged(student, active);
    }

    // ---------------------------------------------------------------------
    // Admin: teachers
    // ---------------------------------------------------------------------

    /// @notice Gives one address the teacher role.
    function addTeacher(address teacher) external onlyRole(ADMIN_ROLE) {
        if (teacher == address(0)) revert EmptyField();
        _grantRole(TEACHER_ROLE, teacher);
        if (!_teacherKnown[teacher]) {
            _teacherKnown[teacher] = true;
            _teacherList.push(teacher);
        }
        emit TeacherAdded(teacher);
    }

    /// @notice Removes the teacher role from one address.
    function removeTeacher(address teacher) external onlyRole(ADMIN_ROLE) {
        _revokeRole(TEACHER_ROLE, teacher);
        if (_teacherKnown[teacher]) {
            _teacherKnown[teacher] = false;
            uint256 length = _teacherList.length;
            for (uint256 i = 0; i < length; i++) {
                if (_teacherList[i] == teacher) {
                    _teacherList[i] = _teacherList[length - 1];
                    _teacherList.pop();
                    break;
                }
            }
        }
        emit TeacherRemoved(teacher);
    }

    /// @notice Returns every address that holds the teacher role.
    function getTeachers() external view returns (address[] memory) {
        return _teacherList;
    }

    // ---------------------------------------------------------------------
    // Teacher: sessions
    // ---------------------------------------------------------------------

    /// @notice Opens a class session. A session is unique per subject, date and slot.
    /// @param subject Name of the subject, for example "Data Structures".
    /// @param date Unix timestamp at midnight of the class day, in UTC.
    /// @param slot Class number of that day, starting at 1.
    function openSession(string calldata subject, uint64 date, uint8 slot)
        external
        onlyRole(TEACHER_ROLE)
        returns (uint256 sessionId)
    {
        if (bytes(subject).length == 0) revert EmptyField();
        if (date == 0 || slot == 0) revert EmptyField();

        bytes32 key = keccak256(abi.encode(subject, date, slot));
        if (_sessions.length != 0 && _sessionKey[key] != 0) revert DuplicateSession();

        sessionId = _sessions.length;
        _sessions.push(
            Session({
                subject: subject,
                date: date,
                slot: slot,
                teacher: msg.sender,
                createdAt: uint64(block.timestamp),
                open: true,
                presentCount: 0,
                absentCount: 0
            })
        );
        // Session 0 is valid, so the key map stores a value that is never zero.
        _sessionKey[key] = sessionId + 1;

        emit SessionOpened(sessionId, subject, date, slot, msg.sender);
    }

    /// @notice Locks or unlocks a session. A locked session rejects new marks.
    function setSessionOpen(uint256 sessionId, bool open) external {
        Session storage s = _session(sessionId);
        if (msg.sender != s.teacher && !hasRole(ADMIN_ROLE, msg.sender)) revert NotSessionOwner();
        s.open = open;
        emit SessionLockChanged(sessionId, open);
    }

    // ---------------------------------------------------------------------
    // Teacher: attendance
    // ---------------------------------------------------------------------

    /// @notice Reverts unless the caller marks classes: a teacher, or the office.
    /// @dev The office may correct any class when the marking teacher is away.
    modifier onlyTeacherOrAdmin() {
        if (!hasRole(TEACHER_ROLE, msg.sender) && !hasRole(ADMIN_ROLE, msg.sender)) {
            revert AccessControlUnauthorizedAccount(msg.sender, TEACHER_ROLE);
        }
        _;
    }

    /// @notice Marks one student present or absent.
    /// @dev Reverts when the new value equals the current value.
    function markAttendance(uint256 sessionId, address student, bool present)
        external
        onlyTeacherOrAdmin
    {
        _mark(sessionId, student, present, true);
    }

    /// @notice Marks many students with the same value in one transaction.
    /// @dev Ids that already hold the requested value are skipped, not reverted.
    function markMany(uint256 sessionId, address[] calldata students, bool present)
        external
        onlyTeacherOrAdmin
    {
        _requireSession(sessionId);
        for (uint256 i = 0; i < students.length; i++) {
            _mark(sessionId, students[i], present, false);
        }
    }

    /// @notice Saves a whole class in one transaction.
    /// @param present Students to mark present.
    /// @param absent Students to mark absent.
    function markBatch(uint256 sessionId, address[] calldata present, address[] calldata absent)
        external
        onlyTeacherOrAdmin
    {
        _requireSession(sessionId);
        for (uint256 i = 0; i < present.length; i++) {
            _mark(sessionId, present[i], true, false);
        }
        for (uint256 i = 0; i < absent.length; i++) {
            _mark(sessionId, absent[i], false, false);
        }
    }

    // ---------------------------------------------------------------------
    // Views
    // ---------------------------------------------------------------------

    function studentCount() external view returns (uint256) {
        return _studentList.length;
    }

    function studentAt(uint256 index) external view returns (address) {
        return _studentList[index];
    }

    function getStudent(address student) external view returns (Student memory) {
        return _students[student];
    }

    function getStudents(uint256 offset, uint256 limit)
        external
        view
        returns (address[] memory addresses, Student[] memory records)
    {
        uint256 total = _studentList.length;
        if (offset >= total) return (new address[](0), new Student[](0));

        uint256 end = offset + limit;
        if (end > total) end = total;
        uint256 size = end - offset;

        addresses = new address[](size);
        records = new Student[](size);
        for (uint256 i = 0; i < size; i++) {
            address student = _studentList[offset + i];
            addresses[i] = student;
            records[i] = _students[student];
        }
    }

    function sessionCount() external view returns (uint256) {
        return _sessions.length;
    }

    function getSession(uint256 sessionId) external view returns (Session memory) {
        return _session(sessionId);
    }

    function getSessions(uint256 offset, uint256 limit)
        external
        view
        returns (Session[] memory page)
    {
        uint256 total = _sessions.length;
        if (offset >= total) return new Session[](0);

        uint256 end = offset + limit;
        if (end > total) end = total;
        uint256 size = end - offset;

        page = new Session[](size);
        for (uint256 i = 0; i < size; i++) {
            page[i] = _sessions[offset + i];
        }
    }

    /// @notice Returns every student that has at least one mark in the session.
    function sessionStudents(uint256 sessionId) external view returns (address[] memory) {
        _requireSession(sessionId);
        return _sessionStudents[sessionId];
    }

    /// @notice Returns the full change history of one student in one session.
    function getTrail(uint256 sessionId, address student) external view returns (Mark[] memory) {
        _requireSession(sessionId);
        return _trails[sessionId][student];
    }

    /// @notice Returns the current value for one student in one session.
    function getMark(uint256 sessionId, address student)
        external
        view
        returns (bool marked, bool present)
    {
        _requireSession(sessionId);
        Mark[] storage trail = _trails[sessionId][student];
        if (trail.length == 0) return (false, false);
        return (true, trail[trail.length - 1].present);
    }

    /// @notice Returns the lifetime counters of one student.
    function studentStats(address student) external view returns (uint32 present, uint32 marked) {
        Student storage s = _students[student];
        return (s.presentCount, s.markedCount);
    }

    /// @notice Returns true when the address holds the teacher role.
    function isTeacher(address account) external view returns (bool) {
        return hasRole(TEACHER_ROLE, account);
    }

    /// @notice Returns true when the address holds the admin role.
    function isAdmin(address account) external view returns (bool) {
        return hasRole(ADMIN_ROLE, account);
    }

    // ---------------------------------------------------------------------
    // Internals
    // ---------------------------------------------------------------------

    function _mark(uint256 sessionId, address student, bool present, bool revertOnSame) private {
        Session storage s = _session(sessionId);
        if (!s.open) revert SessionLocked();

        Student storage st = _students[student];
        if (!st.registered) revert StudentNotRegistered();
        if (!st.active) revert StudentNotRegistered();

        Mark[] storage trail = _trails[sessionId][student];

        if (trail.length == 0) {
            _sessionStudents[sessionId].push(student);
            if (present) {
                s.presentCount++;
                st.presentCount++;
            } else {
                s.absentCount++;
            }
            st.markedCount++;
        } else {
            bool current = trail[trail.length - 1].present;
            if (current == present) {
                if (revertOnSame) revert SameValue();
                return;
            }
            if (present) {
                s.presentCount++;
                s.absentCount--;
                st.presentCount++;
            } else {
                s.presentCount--;
                s.absentCount++;
                st.presentCount--;
            }
        }

        trail.push(
            Mark({present: present, timestamp: uint64(block.timestamp), markedBy: msg.sender})
        );
        emit AttendanceMarked(sessionId, student, present, trail.length, msg.sender);
    }

    function _registerStudent(address student, string memory name, string memory rollNo) private {
        if (student == address(0)) revert EmptyField();
        if (bytes(name).length == 0 || bytes(rollNo).length == 0) revert EmptyField();
        if (_students[student].registered) revert AlreadyRegistered();

        _students[student] = Student({
            name: name,
            rollNo: rollNo,
            registered: true,
            active: true,
            presentCount: 0,
            markedCount: 0
        });
        _studentList.push(student);

        // A direct admin add also closes an open request from the same wallet.
        if (_pendingIndex[student] != 0) _removePending(student);
        if (_requests[student].status != RequestStatus.None) {
            _requests[student].status = RequestStatus.Approved;
        }

        emit StudentRegistered(student, name, rollNo);
    }

    function _removePending(address student) private {
        uint256 position = _pendingIndex[student];
        if (position == 0) return;

        uint256 last = _pendingList.length;
        if (position != last) {
            address moved = _pendingList[last - 1];
            _pendingList[position - 1] = moved;
            _pendingIndex[moved] = position;
        }
        _pendingList.pop();
        delete _pendingIndex[student];
    }

    function _session(uint256 sessionId) private view returns (Session storage) {
        _requireSession(sessionId);
        return _sessions[sessionId];
    }

    function _requireSession(uint256 sessionId) private view {
        if (sessionId >= _sessions.length) revert UnknownSession();
    }
}
