/* =====================================================================
   Practice queries for the DB First database.
   Run in SSMS (connected to PSILENL104) after 01_schema.sql.
   ===================================================================== */
USE SchoolPortalDbFirstDb;
GO

-- 0. DB First has NO migrations: there is no __EFMigrationsHistory table here
SELECT name FROM sys.tables;

-- 1. Seed data inserted by 01_schema.sql
SELECT Id, Name, Email, Designation FROM dbo.Users;
SELECT Id, Code, Title, Credits, CreatedByUserId FROM dbo.Courses;

-- 2. INNER JOIN: every course with the teacher who created it
--    (this is the SQL EF generates for .Include(c => c.CreatedByUser))
SELECT c.Code, c.Title, c.Credits, u.Name AS Teacher
FROM dbo.Courses c
INNER JOIN dbo.Users u ON u.Id = c.CreatedByUserId;

-- 3. LEFT JOIN + GROUP BY: every teacher and how many courses they created (0 included)
SELECT u.Name, COUNT(c.Id) AS CourseCount
FROM dbo.Users u
LEFT JOIN dbo.Courses c ON c.CreatedByUserId = u.Id
WHERE u.Designation = 'Teacher'
GROUP BY u.Name;

-- 4. Subquery: courses with more credits than the average
SELECT Code, Title, Credits
FROM dbo.Courses
WHERE Credits > (SELECT AVG(CAST(Credits AS DECIMAL(5,2))) FROM dbo.Courses);

-- 5. Passwords are stored hashed ($2a$/$2b$...), never in plain text
SELECT Email, LEFT(PasswordHash, 20) + '...' AS HashPreview FROM dbo.Users;

-- 6. The constraints YOU created in 01_schema.sql (EF read these when scaffolding)
SELECT name, type_desc FROM sys.objects
WHERE parent_object_id IN (OBJECT_ID('dbo.Users'), OBJECT_ID('dbo.Courses'))
ORDER BY type_desc, name;
