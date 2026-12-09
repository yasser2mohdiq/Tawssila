package com.tawssila.backend.service;

public record NotificationDeliveryEvent(String email, String telephone, String type, String message) {
}
