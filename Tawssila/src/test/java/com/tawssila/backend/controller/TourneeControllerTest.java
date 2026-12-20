package com.tawssila.backend.controller;

import com.tawssila.backend.service.TourneeService;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class TourneeControllerTest {

    @Test
    void returnsNoContentWhenCourierHasNoTourToday() {
        TourneeService tourneeService = mock(TourneeService.class);
        Authentication authentication = mock(Authentication.class);
        when(authentication.getName()).thenReturn("livreur@example.com");
        when(tourneeService.tourneeAujourdhui("livreur@example.com")).thenReturn(Optional.empty());

        var response = new TourneeController(tourneeService).aujourdhui(authentication);

        assertEquals(HttpStatus.NO_CONTENT, response.getStatusCode());
        assertNull(response.getBody());
    }
}
