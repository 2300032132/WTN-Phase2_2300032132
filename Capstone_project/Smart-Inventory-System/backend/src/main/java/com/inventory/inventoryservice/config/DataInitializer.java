package com.inventory.inventoryservice.config;

import com.inventory.inventoryservice.entity.Category;
import com.inventory.inventoryservice.entity.Role;
import com.inventory.inventoryservice.entity.User;
import com.inventory.inventoryservice.repository.CategoryRepository;
import com.inventory.inventoryservice.repository.RoleRepository;
import com.inventory.inventoryservice.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final PasswordEncoder passwordEncoder;
    private final boolean seedEnabled;

    public DataInitializer(
            RoleRepository roleRepository,
            UserRepository userRepository,
            CategoryRepository categoryRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.seed.enabled:true}") boolean seedEnabled) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.passwordEncoder = passwordEncoder;
        this.seedEnabled = seedEnabled;
    }

    @Override
    public void run(String... args) {
        Role adminRole = roleRepository.findByNameIgnoreCase("ADMIN")
                .orElseGet(() -> roleRepository.save(new Role("ADMIN", "Full system administrator access")));
        Role employeeRole = roleRepository.findByNameIgnoreCase("EMPLOYEE")
                .orElseGet(() -> roleRepository.save(new Role("EMPLOYEE", "Warehouse & inventory operations staff")));

        if (!seedEnabled) {
            return;
        }

        if (!userRepository.existsByEmailIgnoreCase("admin@stockflow.local")) {
            User admin = new User();
            admin.setFullName("System Administrator");
            admin.setEmail("admin@stockflow.local");
            admin.setPassword(passwordEncoder.encode("Admin@123"));
            admin.setPhone("9876543210");
            admin.setDepartment("Administration");
            admin.setRole(adminRole);
            admin.setActive(true);
            userRepository.save(admin);
            log.info("Seeded default ADMIN user: admin@stockflow.local");
        }

        if (!userRepository.existsByEmailIgnoreCase("employee@stockflow.local")) {
            User employee = new User();
            employee.setFullName("Warehouse Associate");
            employee.setEmail("employee@stockflow.local");
            employee.setPassword(passwordEncoder.encode("Employee@123"));
            employee.setPhone("9876543211");
            employee.setDepartment("Warehouse Operations");
            employee.setRole(employeeRole);
            employee.setActive(true);
            userRepository.save(employee);
            log.info("Seeded default EMPLOYEE user: employee@stockflow.local");
        }

        if (categoryRepository.count() == 0) {
            List.of(
                    new Category("Electronics", "Electronic devices, computers, and accessories"),
                    new Category("Office Supplies", "Stationery, paper, and office consumables"),
                    new Category("Furniture", "Desks, chairs, and warehouse shelving"),
                    new Category("Packaging", "Boxes, tape, pallets, and shipping materials"),
                    new Category("Hardware", "Tools, fasteners, and maintenance equipment")
            ).forEach(categoryRepository::save);
            log.info("Seeded default product categories.");
        }
    }
}
