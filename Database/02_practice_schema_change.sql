/* =====================================================================
   PRACTICE (GUIDE Phase 3.5): how a schema change works in DB FIRST.
   The change starts HERE, in SQL Server - not in C#.
   Run PART A, re-scaffold, look at the new property; then run PART B
   and re-scaffold again to go back.
   ===================================================================== */
USE SchoolPortalDbFirstDb;
GO

/* ---------- PART A: add a column ---------- */
ALTER TABLE dbo.Courses ADD MaxStudents INT NULL;
GO
-- now in Visual Studio: run the Scaffold-DbContext command again with -Force
-- -> Models/Course.cs gets:  public int? MaxStudents { get; set; }


/* ---------- PART B: undo it (run when you are done looking) ---------- */
-- ALTER TABLE dbo.Courses DROP COLUMN MaxStudents;
-- GO
-- then re-scaffold with -Force again -> the property disappears
