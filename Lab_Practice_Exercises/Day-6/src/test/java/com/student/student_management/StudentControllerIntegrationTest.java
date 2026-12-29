package com.student.student_management;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import tools.jackson.databind.ObjectMapper;

@WebMvcTest(StudentController.class)
class StudentControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private StudentRepository studentRepository;

    private Student sampleStudent;

    @BeforeEach
    void setUp() {
        sampleStudent = new Student(1, "Poojitha", "CSE", "poojitha@example.com", 90);
    }

    // 1. POST /students - Create Student
    @Test
    void testAddStudent() throws Exception {
        when(studentRepository.save(any(Student.class))).thenReturn(sampleStudent);

        mockMvc.perform(post("/students")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(sampleStudent)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.studentId").value(1))
                .andExpect(jsonPath("$.studentName").value("Poojitha"))
                .andExpect(jsonPath("$.department").value("CSE"))
                .andExpect(jsonPath("$.email").value("poojitha@example.com"))
                .andExpect(jsonPath("$.marks").value(90));

        verify(studentRepository, times(1)).save(any(Student.class));
    }

    // 2. GET /students - Get All Students
    @Test
    void testGetAllStudents() throws Exception {
        Student secondStudent = new Student(2, "Arjun", "ECE", "arjun@example.com", 85);
        when(studentRepository.findAll()).thenReturn(List.of(sampleStudent, secondStudent));

        mockMvc.perform(get("/students"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].studentName").value("Poojitha"))
                .andExpect(jsonPath("$[1].studentName").value("Arjun"));

        verify(studentRepository, times(1)).findAll();
    }

    // 3. GET /students/{id} - Student Found
    @Test
    void testGetStudentById_Found() throws Exception {
        when(studentRepository.findById(1)).thenReturn(Optional.of(sampleStudent));

        mockMvc.perform(get("/students/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.studentId").value(1))
                .andExpect(jsonPath("$.studentName").value("Poojitha"))
                .andExpect(jsonPath("$.department").value("CSE"));

        verify(studentRepository, times(1)).findById(1);
    }

    // 4. GET /students/{id} - Student Not Found
    @Test
    void testGetStudentById_NotFound() throws Exception {
        when(studentRepository.findById(99)).thenReturn(Optional.empty());

        mockMvc.perform(get("/students/99"))
                .andExpect(status().isNotFound());

        verify(studentRepository, times(1)).findById(99);
    }

    // 5. PUT /students/{id} - Update Student
    @Test
    void testUpdateStudent_Found() throws Exception {
        Student updatedDetails = new Student(1, "Poojitha K", "IT", "poojitha.k@example.com", 95);
        when(studentRepository.findById(1)).thenReturn(Optional.of(sampleStudent));
        when(studentRepository.save(any(Student.class))).thenReturn(updatedDetails);

        mockMvc.perform(put("/students/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updatedDetails)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.studentName").value("Poojitha K"))
                .andExpect(jsonPath("$.department").value("IT"))
                .andExpect(jsonPath("$.marks").value(95));

        verify(studentRepository, times(1)).findById(1);
        verify(studentRepository, times(1)).save(any(Student.class));
    }

    // 6. DELETE /students/{id} - Student Deleted
    @Test
    void testDeleteStudent_Found() throws Exception {
        when(studentRepository.existsById(1)).thenReturn(true);

        mockMvc.perform(delete("/students/1"))
                .andExpect(status().isOk())
                .andExpect(content().string("Student deleted successfully"));

        verify(studentRepository, times(1)).existsById(1);
        verify(studentRepository, times(1)).deleteById(1);
    }

    // 7. DELETE /students/{id} - Student Not Found
    @Test
    void testDeleteStudent_NotFound() throws Exception {
        when(studentRepository.existsById(99)).thenReturn(false);

        mockMvc.perform(delete("/students/99"))
                .andExpect(status().isNotFound());

        verify(studentRepository, times(1)).existsById(99);
        verify(studentRepository, never()).deleteById(99);
    }
}
