package com.example.academia.config;

import com.example.academia.repository.IPessoaRepository;
import com.example.academia.security.JwtAuthenticationFilter;
import com.example.academia.security.JwtService;
import com.example.academia.security.SecurityErrorHandler;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    /*
      CORS para o front-end externo. As origens vêm de app.cors.allowed-origins
      (application.yaml), separadas por vírgula.
      Sem cookies/sessão (JWT no header Authorization), então allowCredentials = false.
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${app.cors.allowed-origins}") List<String> allowedOrigins) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(allowedOrigins);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept"));
        config.setExposedHeaders(List.of("Authorization"));
        config.setAllowCredentials(false);
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    // ADMIN possui as authorities ROLE_ADMIN e ROLE_FUNCIONARIO (ver UsuarioAutenticado),
    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http, JwtService jwtService,
                                           IPessoaRepository ipessoaRepository,
                                           SecurityErrorHandler errorHandler) throws Exception {
        http
                .cors(Customizer.withDefaults())
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(e -> e
                        .authenticationEntryPoint(errorHandler)
                        .accessDeniedHandler(errorHandler))
                .authorizeHttpRequests(auth -> auth
                        // Preflight CORS
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        // Públicos
                        .requestMatchers(HttpMethod.POST, "/auth/login", "/alunos/autocadastro").permitAll()
                        .requestMatchers(HttpMethod.GET, "/v1/planos", "/v1/planos/*",
                                "/v1/modalidades", "/v1/modalidades/*").permitAll()
                        .requestMatchers("/error").permitAll()

                        // Somente ADMIN
                        .requestMatchers("/v1/planos/**", "/v1/modalidades/**").hasRole("ADMIN")

                        .requestMatchers(HttpMethod.GET, "/funcionarios/{id:\\d+}").hasRole("FUNCIONARIO")
                        .requestMatchers(HttpMethod.PUT, "/funcionarios/{id:\\d+}").hasRole("FUNCIONARIO")
                        // Demais: cadastros, listagens, /todos, reativar, desativar
                        .requestMatchers("/funcionarios/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/alunos/todos").hasRole("ADMIN")

                        // FUNCIONARIO e ADMIN
                        .requestMatchers(HttpMethod.POST, "/alunos/cadastros").hasRole("FUNCIONARIO")
                        .requestMatchers(HttpMethod.GET, "/alunos").hasRole("FUNCIONARIO")
                        .requestMatchers(HttpMethod.PATCH, "/alunos/*/desativar", "/alunos/*/reativar").hasRole("FUNCIONARIO")
                        .requestMatchers(HttpMethod.PUT, "/auth/contas/*").hasRole("FUNCIONARIO")

                        .requestMatchers("/swagger-ui.html", "/swagger-ui/**",
                                "/v3/api-docs", "/v3/api-docs/**").permitAll()
                        // Autenticado (ALUNO, FUNCIONARIO, ADMIN)
                        // GET/PUT /alunos/{id}, PUT /auth/senha, /v1/contratos/**, /v1/pagamentos/**:
                        .anyRequest().authenticated())
                .addFilterBefore(new JwtAuthenticationFilter(jwtService, ipessoaRepository),
                        UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}