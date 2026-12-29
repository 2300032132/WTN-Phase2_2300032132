
package com.student.student_management;

import java.util.List;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

@RestController
@RequestMapping("/students")
public class StudentController {

    private final StudentRepository studentRepository;

    public StudentController(StudentRepository studentRepository) {
        this.studentRepository = studentRepository;
    }

    // Add Student
    @PostMapping
    public Student addStudent(@RequestBody Student student) {
        return studentRepository.save(student);
    }

    // Get All Students
    @GetMapping
    public List<Student> getAllStudents() {
        return studentRepository.findAll();
    }

    // Get Student By ID
    @GetMapping("/{id}")
    public ResponseEntity<Student> getStudentById(@PathVariable int id) {
        return studentRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Update Student
    @PutMapping("/{id}")
    public ResponseEntity<Student> updateStudent(
            @PathVariable int id,
            @RequestBody Student student) {

        return studentRepository.findById(id).map(existingStudent -> {

            existingStudent.setStudentName(student.getStudentName());
            existingStudent.setDepartment(student.getDepartment());
            existingStudent.setEmail(student.getEmail());
            existingStudent.setMarks(student.getMarks());

            Student updatedStudent = studentRepository.save(existingStudent);

            return ResponseEntity.ok(updatedStudent);

        }).orElse(ResponseEntity.notFound().build());
    }

    // Delete Student
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteStudent(@PathVariable int id) {

        if (studentRepository.existsById(id)) {
            studentRepository.deleteById(id);
            return ResponseEntity.ok("Student deleted successfully");
        }

        return ResponseEntity.notFound().build();
    }

    // Find Students By Department
    @GetMapping("/search/department/{department}")
    public List<Student> getByDepartment(@PathVariable String department) {
        return studentRepository.findByDepartment(department);
    }

    // Find Students By Name
    @GetMapping("/search/name/{name}")
    public List<Student> getByName(@PathVariable String name) {
        return studentRepository.findByStudentName(name);
    }

    // Find Students By Marks
    @GetMapping("/search/marks/{marks}")
    public List<Student> getByMarks(@PathVariable int marks) {
        return studentRepository.findByMarksGreaterThan(marks);
    }

    // Pagination
    @GetMapping("/page")
    public Page<Student> getStudentsByPage(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "2") int size) {

        Pageable pageable = PageRequest.of(page, size);
        return studentRepository.findAll(pageable);
    }

    // Sort Students By Name
    @GetMapping("/sort/name")
    public List<Student> sortByName() {
        return studentRepository.findAll(
                Sort.by(Sort.Direction.ASC, "studentName"));
    }

    // Sort Students By Marks
    @GetMapping("/sort/marks")
    public List<Student> sortByMarks() {
        return studentRepository.findAll(
                Sort.by(Sort.Direction.ASC, "marks"));
    }

    // JPQL: Search Students By Department
    @GetMapping("/jpql/department/{department}")
    public List<Student> getStudentsByDepartmentJPQL(
            @PathVariable String department) {

        return studentRepository.findStudentsByDepartmentJPQL(department);
    }

    // JPQL: Search Students By Marks
    @GetMapping("/jpql/marks/{marks}")
    public List<Student> getStudentsByMarksJPQL(
            @PathVariable int marks) {

        return studentRepository.findStudentsWithMarksGreaterThanJPQL(marks);
    }

    // JPQL: Search Students By Name
    @GetMapping("/jpql/name/{name}")
    public List<Student> searchStudentsByNameJPQL(
            @PathVariable String name) {

        return studentRepository.searchByStudentNameJPQL(name);
    }
}
