-- Transaction-local security context used by the server application.
-- set_config(..., true) keeps values transaction-local in pooled connections.

DO $$
DECLARE
  table_name text;
  table_names text[] := ARRAY[
    'SchoolMembership',
    'UserRoleAssignment',
    'Role',
    'RolePermission',
    'Parent',
    'Student',
    'StudentParent',
    'Department',
    'Staff',
    'Teacher',
    'TeacherSubject',
    'AcademicYear',
    'Class',
    'Section',
    'Subject',
    'StudentEnrollment',
    'StudentDocument',
    'Attendance',
    'StaffAttendance',
    'Period',
    'Timetable',
    'Examination',
    'ExamSubject',
    'Grade',
    'Marks',
    'FeeCategory',
    'FeeStructure',
    'FeeInstallment',
    'Discount',
    'StudentFee',
    'Invoice',
    'InvoiceItem',
    'Payment',
    'PaymentTransaction',
    'Refund',
    'Assignment',
    'AssignmentSubmission',
    'Announcement',
    'Notification',
    'PushSubscription',
    'Message',
    'Book',
    'BookIssue',
    'LeaveRequest',
    'AuditLog'
  ];
BEGIN
  FOREACH table_name IN ARRAY table_names
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', table_name);

    EXECUTE format(
      'CREATE POLICY %I ON %I FOR SELECT USING (
        NULLIF(current_setting(''app.current_school_id'', true), '''') IS NOT NULL
        AND "schoolId" = current_setting(''app.current_school_id'', true)
      )',
      table_name || '_tenant_select',
      table_name
    );

    EXECUTE format(
      'CREATE POLICY %I ON %I FOR INSERT WITH CHECK (
        NULLIF(current_setting(''app.current_school_id'', true), '''') IS NOT NULL
        AND "schoolId" = current_setting(''app.current_school_id'', true)
      )',
      table_name || '_tenant_insert',
      table_name
    );

    EXECUTE format(
      'CREATE POLICY %I ON %I FOR UPDATE USING (
        NULLIF(current_setting(''app.current_school_id'', true), '''') IS NOT NULL
        AND "schoolId" = current_setting(''app.current_school_id'', true)
      ) WITH CHECK (
        NULLIF(current_setting(''app.current_school_id'', true), '''') IS NOT NULL
        AND "schoolId" = current_setting(''app.current_school_id'', true)
      )',
      table_name || '_tenant_update',
      table_name
    );

    EXECUTE format(
      'CREATE POLICY %I ON %I FOR DELETE USING (
        NULLIF(current_setting(''app.current_school_id'', true), '''') IS NOT NULL
        AND "schoolId" = current_setting(''app.current_school_id'', true)
      )',
      table_name || '_tenant_delete',
      table_name
    );
  END LOOP;
END $$;

-- The application role must not own these tables or have BYPASSRLS.
-- Privileged migration credentials remain outside ordinary application queries.
