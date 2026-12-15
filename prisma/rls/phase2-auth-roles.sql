DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sms_auth') THEN
    CREATE ROLE sms_auth NOLOGIN;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sms_app') THEN
    CREATE ROLE sms_app NOLOGIN;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO sms_auth, sms_app;

GRANT SELECT, INSERT, UPDATE ON TABLE
  "User",
  "Account",
  "Session",
  "VerificationToken",
  "PasswordResetToken",
  "LoginAttempt"
TO sms_auth;

GRANT SELECT ON TABLE
  "School",
  "SchoolMembership",
  "Role",
  "Permission",
  "RolePermission",
  "UserRoleAssignment"
TO sms_auth;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  "SchoolMembership",
  "UserRoleAssignment",
  "Role",
  "RolePermission",
  "Parent",
  "Student",
  "StudentParent",
  "Department",
  "Staff",
  "Teacher",
  "TeacherSubject",
  "AcademicYear",
  "Class",
  "Section",
  "Subject",
  "StudentEnrollment",
  "StudentDocument",
  "Attendance",
  "StaffAttendance",
  "Period",
  "Timetable",
  "Examination",
  "ExamSubject",
  "Grade",
  "Marks",
  "FeeCategory",
  "FeeStructure",
  "FeeInstallment",
  "Discount",
  "StudentFee",
  "Invoice",
  "InvoiceItem",
  "Payment",
  "PaymentTransaction",
  "Refund",
  "Assignment",
  "AssignmentSubmission",
  "Announcement",
  "Notification",
  "PushSubscription",
  "Message",
  "Book",
  "BookIssue",
  "LeaveRequest",
  "AuditLog"
TO sms_app;

-- Authentication lookup is intentionally limited to the dedicated auth role.
CREATE POLICY "SchoolMembership_auth_lookup" ON "SchoolMembership"
  FOR SELECT TO sms_auth USING (true);

CREATE POLICY "UserRoleAssignment_auth_lookup" ON "UserRoleAssignment"
  FOR SELECT TO sms_auth USING (true);

CREATE POLICY "Role_auth_lookup" ON "Role"
  FOR SELECT TO sms_auth USING (true);

CREATE POLICY "RolePermission_auth_lookup" ON "RolePermission"
  FOR SELECT TO sms_auth USING (true);

CREATE POLICY "Permission_auth_lookup" ON "Permission"
  FOR SELECT TO sms_auth USING (true);

CREATE POLICY "School_auth_lookup" ON "School"
  FOR SELECT TO sms_auth USING (true);
