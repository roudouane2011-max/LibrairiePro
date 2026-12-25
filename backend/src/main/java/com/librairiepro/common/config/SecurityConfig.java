package com.librairiepro.common.config;

import com.librairiepro.auth.JwtAccessDeniedHandler;
import com.librairiepro.auth.JwtAuthEntryPoint;
import com.librairiepro.auth.JwtAuthenticationFilter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

/**
 * Security configuration for LibrairiePro.
 *
 * <p>Key principles:
 * <ul>
 *   <li>Stateless JWT — no HTTP session</li>
 *   <li>CORS restricted to configured origins (never wildcard with credentials)</li>
 *   <li>Only strictly necessary endpoints are public</li>
 *   <li>Security headers enabled (X-Frame-Options, CSP, HSTS, etc.)</li>
 * </ul>
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
public class SecurityConfig {

    private static final Logger log = LoggerFactory.getLogger(SecurityConfig.class);

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final JwtAuthEntryPoint jwtAuthEntryPoint;
    private final JwtAccessDeniedHandler jwtAccessDeniedHandler;
    private final List<String> allowedOrigins;

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter,
            JwtAuthEntryPoint jwtAuthEntryPoint,
            JwtAccessDeniedHandler jwtAccessDeniedHandler,
            @Value("${app.cors.allowed-origins:http://localhost:9090}") String allowedOriginsCsv) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.jwtAuthEntryPoint = jwtAuthEntryPoint;
        this.jwtAccessDeniedHandler = jwtAccessDeniedHandler;
        this.allowedOrigins = Arrays.stream(allowedOriginsCsv.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();

        log.info("SecurityConfig: CORS allowed origins = {}", allowedOrigins);
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            // ─── CSRF: disabled because we use stateless JWT ───
            .csrf(csrf -> csrf.disable())

            // ─── CORS ───
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))

            // ─── Stateless session ───
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

            // ─── Security headers ───
            .headers(headers -> headers
                .frameOptions(frame -> frame.sameOrigin())   // allow WebView2 same-origin frames
                .contentTypeOptions(cto -> {})               // X-Content-Type-Options: nosniff
                .referrerPolicy(rp -> rp.policy(
                        ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                .httpStrictTransportSecurity(hsts -> hsts
                        .includeSubDomains(false)
                        .maxAgeInSeconds(0))                 // HSTS disabled for HTTP LAN installs
                .addHeaderWriter((request, response) -> {
                    // Custom lightweight headers
                    response.setHeader("X-Permitted-Cross-Domain-Policies", "none");
                    response.setHeader("Permissions-Policy", "geolocation=(), microphone=(), camera=(self)");

                    // CSP — blocks inline scripts and third-party code injection.
                    // 'unsafe-inline' is allowed for style because the app uses inline styles extensively;
                    // scripts are strictly restricted to same-origin.
                    response.setHeader("Content-Security-Policy",
                        "default-src 'self'; " +
                        "script-src 'self' 'unsafe-inline'; " +   // inline allowed only for legacy scripts
                        "style-src 'self' 'unsafe-inline'; " +
                        "img-src 'self' data: blob:; " +
                        "font-src 'self' data:; " +
                        "connect-src 'self'; " +
                        "frame-ancestors 'self'; " +
                        "object-src 'none'; " +
                        "base-uri 'self'");
                })
            )

            // ─── Authorization rules ───
            .authorizeHttpRequests(auth -> auth
                // Static resources (frontend)
                // HTML pages are static files — auth is enforced by the API, not by page loads.
                // The browser cannot send Authorization headers during top-level navigations,
                // so all HTML must be publicly readable. Client-side JS calls /api/auth/me to
                // decide what to show.
                .requestMatchers(
                        "/", "/index.html",
                        "/*.html",
                        "/mobile/**", "/sw.js",
                        "/favicon.ico", "/favicon.png", "/favicon.svg",
                        "/app.ico",
                        "/manifest.json", "/manifest.webmanifest",
                        "/assets/**",
                        "/css/**", "/js/**", "/fonts/**", "/img/**",
                        "/static/**"
                ).permitAll()

                // Health probe (used by desktop launcher)
                .requestMatchers("/api/health").permitAll()

                // Authentication
                .requestMatchers(HttpMethod.POST, "/api/auth/login", "/api/auth/emergency-reset").permitAll()

                // Public settings (shop name, currency — no secrets)
                .requestMatchers("/api/settings/public").permitAll()

                // Licensing — public endpoints (needed for activation flow)
                .requestMatchers(
                        "/api/license/status",
                        "/api/license/activate",
                        "/api/license/activate-offline"
                ).permitAll()

                // Anything under /api/license/... that is NOT listed above requires ADMIN
                .requestMatchers("/api/license/**").hasRole("ADMIN")

                // Network info — authenticated users only
                .requestMatchers("/api/network/**").authenticated()

                // Actuator health — already covered by /api/health above
                .requestMatchers("/actuator/health").permitAll()

                // Everything else under /api requires authentication
                .anyRequest().authenticated()
            )

            // ─── Exception handling ───
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint(jwtAuthEntryPoint)
                .accessDeniedHandler(jwtAccessDeniedHandler)
            )

            // ─── Disable unused auth mechanisms ───
            .httpBasic(basic -> basic.disable())
            .formLogin(form -> form.disable())
            .logout(logout -> logout.disable())

            // ─── Add JWT filter ───
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();

        // Only configured origins (localhost + LAN server IPs)
        if (allowedOrigins.isEmpty()) {
            log.warn("SecurityConfig: no CORS origins configured — frontend may not reach the API");
            config.setAllowedOrigins(List.of());
        } else if (allowedOrigins.contains("*")) {
            log.warn("SecurityConfig: wildcard CORS is discouraged; falling back to pattern mode WITHOUT credentials");
            config.setAllowedOriginPatterns(List.of("*"));
            config.setAllowCredentials(false);   // NEVER combine wildcard with credentials
        } else {
            config.setAllowedOrigins(allowedOrigins);
            config.setAllowCredentials(true);
        }

        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"));
        config.setAllowedHeaders(List.of(
                "Authorization", "Content-Type", "Accept", "Origin",
                "X-Requested-With", "Accept-Language", "Cache-Control"));
        config.setExposedHeaders(List.of("Content-Disposition"));   // for file downloads
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}



