package com.tawssila.backend.dto;

import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;

public record DocumentFile(Resource resource, String filename, MediaType mediaType) {
}
