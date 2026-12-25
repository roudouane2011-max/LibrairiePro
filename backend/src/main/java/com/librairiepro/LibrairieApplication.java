package com.librairiepro;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@SpringBootApplication
@EnableScheduling
@EnableJpaAuditing
public class LibrairieApplication {

    public static void main(String[] args) {
        SpringApplication.run(LibrairieApplication.class, args);
    }
}

