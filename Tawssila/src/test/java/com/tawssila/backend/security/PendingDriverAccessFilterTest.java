package com.tawssila.backend.security;

import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PendingDriverAccessFilterTest {

    private final PendingDriverAccessFilter filter = new PendingDriverAccessFilter();

    @AfterEach
    void clearAuthentication() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void blocksPendingDriverFromDeliveryEndpoints() throws Exception {
        authenticatePendingDriver();
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/livreur/commandes/3/accepter");
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        assertEquals(403, response.getStatus());
        assertTrue(response.getContentAsString().contains("attente de validation"));
    }

    @Test
    void allowsPendingDriverToSubmitDocuments() throws Exception {
        authenticatePendingDriver();
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/livreur/documents");
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        assertEquals(200, response.getStatus());
        assertTrue(chain.getRequest() == request);
    }

    @Test
    void allowsPendingDriverToReplaceOrRemoveTheirDocuments() throws Exception {
        authenticatePendingDriver();
        MockHttpServletRequest request = new MockHttpServletRequest("DELETE", "/api/livreur/documents/12");
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        assertEquals(200, response.getStatus());
        assertTrue(chain.getRequest() == request);
    }

    private void authenticatePendingDriver() {
        var authentication = new UsernamePasswordAuthenticationToken(
                "driver@example.com",
                null,
                List.of(new SimpleGrantedAuthority("ROLE_LIVREUR_PENDING")));
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }
}
