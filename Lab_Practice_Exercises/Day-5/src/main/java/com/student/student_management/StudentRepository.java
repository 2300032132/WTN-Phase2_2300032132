
package com.student.student_management;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface StudentRepository extends JpaRepository<Student, Integer> {

    List<Student> findByDepartment(String department);

    List<Student> findByStudentName(String studentName);

    List<Student> findByMarksGreaterThan(int marks);

    // Custom JPQL: Search students by department
    @Query("SELECT s FROM Student s WHERE s.department = :department")
    List<Student> findStudentsByDepartmentJPQL(
            @Param("department") String department);

    // Custom JPQL: Find students with marks greater than given marks
    @Query("SELECT s FROM Student s WHERE s.marks > :marks")
    List<Student> findStudentsWithMarksGreaterThanJPQL(
            @Param("marks") int marks);

    // Custom JPQL: Search students by name
    @Query("SELECT s FROM Student s WHERE LOWER(s.studentName) LIKE LOWER(CONCAT('%', :name, '%'))")
    List<Student> searchByStudentNameJPQL(
            @Param("name") String name);
}
