package com.student.student_management;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.student.student_management.exception.StudentNotFoundException;

@ExtendWith(MockitoExtension.class)
class StudentServiceTest {

    @Mock
    private StudentRepository studentRepository;

    @InjectMocks
    private StudentService studentService;

    private Student sampleStudent;

    @BeforeEach
    void setUp() {
        sampleStudent = new Student(1, "Poojitha", "CSE", "poojitha@example.com", 90);
    }

    // 1. Student creation
    @Test
    void testAddStudent() {
        when(studentRepository.save(sampleStudent)).thenReturn(sampleStudent);

        Student savedStudent = studentService.addStudent(sampleStudent);

        assertNotNull(savedStudent);
        assertEquals(1, savedStudent.getStudentId());
        assertEquals("Poojitha", savedStudent.getStudentName());
        assertEquals("CSE", savedStudent.getDepartment());
        assertEquals("poojitha@example.com", savedStudent.getEmail());
        assertEquals(90, savedStudent.getMarks());
        verify(studentRepository, times(1)).save(sampleStudent);
    }

    // 2. Student retrieval (by ID)
    @Test
    void testGetStudentById_Found() {
        when(studentRepository.findById(1)).thenReturn(Optional.of(sampleStudent));

        Student foundStudent = studentService.getStudentById(1);

        assertNotNull(foundStudent);
        assertEquals(1, foundStudent.getStudentId());
        assertEquals("Poojitha", foundStudent.getStudentName());
        verify(studentRepository, times(1)).findById(1);
    }

    // 2b. Student retrieval (all students)
    @Test
    void testGetAllStudents() {
        Student secondStudent = new Student(2, "Arjun", "ECE", "arjun@example.com", 85);
        when(studentRepository.findAll()).thenReturn(List.of(sampleStudent, secondStudent));

        List<Student> students = studentService.getAllStudents();

        assertEquals(2, students.size());
        assertEquals("Poojitha", students.get(0).getStudentName());
        assertEquals("Arjun", students.get(1).getStudentName());
        verify(studentRepository, times(1)).findAll();
    }

    // 3. Student not found
    @Test
    void testGetStudentById_NotFound() {
        when(studentRepository.findById(99)).thenReturn(Optional.empty());

        StudentNotFoundException exception = assertThrows(
                StudentNotFoundException.class,
                () -> studentService.getStudentById(99)
        );

        assertEquals("Student not found with id: 99", exception.getMessage());
        verify(studentRepository, times(1)).findById(99);
    }

    // 4. Student deletion (success)
    @Test
    void testDeleteStudent_Success() {
        when(studentRepository.existsById(1)).thenReturn(true);

        studentService.deleteStudent(1);

        verify(studentRepository, times(1)).existsById(1);
        verify(studentRepository, times(1)).deleteById(1);
    }

    // 4b. Student deletion (not found)
    @Test
    void testDeleteStudent_NotFound() {
        when(studentRepository.existsById(99)).thenReturn(false);

        StudentNotFoundException exception = assertThrows(
                StudentNotFoundException.class,
                () -> studentService.deleteStudent(99)
        );

        assertEquals("Student not found with id: 99", exception.getMessage());
        verify(studentRepository, times(1)).existsById(99);
        verify(studentRepository, never()).deleteById(99);
    }
}
