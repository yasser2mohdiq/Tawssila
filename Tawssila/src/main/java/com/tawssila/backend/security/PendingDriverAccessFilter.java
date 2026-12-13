package com.tawssila.backend.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.lang.NonNull;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class PendingDriverAccessFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain) throws ServletException, IOException {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        boolean pendingDriver = authentication != null && authentication.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_LIVREUR_PENDING".equals(authority.getAuthority()));

        if (pendingDriver && !isAllowed(request)) {
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
            response.setContentType("application/json");
            response.setCharacterEncoding("UTF-8");
            response.getWriter().write(
                    "{\"status\":403,\"error\":\"Forbidden\",\"message\":\"Compte livreur en attente de validation\"}");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private boolean isAllowed(HttpServletRequest request) {
        String path = request.getRequestURI();
        String method = request.getMethod();
        if ("OPTIONS".equals(method)) {
            return true;
        }
        if ("/api/livreur/documents".equals(path)) {
            return "GET".equals(method) || "POST".equals(method);
        }
        if ("DELETE".equals(method) && path.matches("/api/livreur/documents/\\d+")) {
            return true;
        }
        return ("GET".equals(method) && ("/api/auth/me".equals(path)
                || "/api/notifications".equals(path)
                || "/api/notifications/unread-count".equals(path)))
                || ("POST".equals(method) && ("/api/auth/logout".equals(path)
                || "/api/auth/refresh".equals(path)
                || "/api/auth/change-password".equals(path)));
    }
}
