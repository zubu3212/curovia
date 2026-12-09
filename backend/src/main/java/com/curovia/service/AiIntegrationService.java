package com.curovia.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@Service
public class AiIntegrationService {

    private static final Logger logger = LoggerFactory.getLogger(AiIntegrationService.class);

    @Value("${curovia.ai-service.url:http://localhost:8000}")
    private String aiServiceUrl;

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public JsonNode parsePreferences(String text) {
        return restTemplate.postForObject(aiServiceUrl + "/api/ai/parse-constraints",
                Map.of("preference_text", text), JsonNode.class);
    }

    public String extractTextFromDocument(byte[] fileBytes, String filename) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("file", new ByteArrayResource(fileBytes) {
                @Override
                public String getFilename() {
                    return filename;
                }
            });

            HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);
            ResponseEntity<JsonNode> response = restTemplate.postForEntity(
                    aiServiceUrl + "/api/ai/ocr-extract", requestEntity, JsonNode.class);

            if (response.getBody() != null && response.getBody().path("raw_text").isTextual()) {
                return response.getBody().path("raw_text").asText();
            }
        } catch (RestClientException e) {
            logger.warn("AI Service OCR endpoint call failed: {}", e.getClass().getSimpleName());
        }

        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "OCR service is temporarily unavailable");
    }

    public JsonNode structurePrescription(String rawText) {
        if (rawText != null && !rawText.trim().isEmpty()) {
            try {
                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.APPLICATION_JSON);

                Map<String, String> payload = Collections.singletonMap("raw_text", rawText);
                HttpEntity<Map<String, String>> requestEntity = new HttpEntity<>(payload, headers);

                ResponseEntity<JsonNode> response = restTemplate.postForEntity(
                        aiServiceUrl + "/api/ai/structure-prescription", requestEntity, JsonNode.class);

                if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                    return response.getBody();
                }
            } catch (Exception e) {
                logger.warn("AI Service structuring endpoint unavailable ({})", e.getMessage());
            }
        }

        // Return safe unreadable structure with ZERO fake items (Clinical Safety Guarantee)
        try {
            String safeEmptyJson = """
            {
              "doctor_name": null,
              "clinic_name": null,
              "prescription_date": null,
              "extracted_items": [],
              "extracted_medicines": [],
              "total_items": 0,
              "is_unreadable": true,
              "safety_warning_bangla": "⚠️ প্রেসক্রিপশনের ছবিটি অস্পষ্ট অথবা কোনো পরিচিত টেস্ট/ঔষধ চিহ্নিত করা সম্ভব হয়নি। রোগীর জীবনের নিরাপত্তার স্বার্থে কিউরোভিয়া কোনো অনুমানমূলক বা ভুল ঔষধ তৈরি করবে না। অনুগ্রহ করে নিজে টেস্ট বা প্রেসক্রিপশনের ঔষধ যোগ করুন অথবা পরিষ্কার ছবি আপলোড করুন।",
              "safety_disclaimer": "Medical Safety Pledge: Curovia never guesses unreadable medications or diagnoses."
            }
            """;
            return objectMapper.readTree(safeEmptyJson);
        } catch (Exception ex) {
            throw new RuntimeException("Error generating safe prescription structure", ex);
        }
    }

    public JsonNode askBanglaAssistant(String question, Map<String, Object> planContext, String language) {
        boolean english = language.equals("en");
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            Map<String, Object> payload = new HashMap<>();
            payload.put("question", question);
            payload.put("plan_context", planContext);
            payload.put("language", english ? "en" : "bn");

            HttpEntity<Map<String, Object>> requestEntity = new HttpEntity<>(payload, headers);
            ResponseEntity<JsonNode> response = restTemplate.postForEntity(
                    aiServiceUrl + "/api/ai/bangla-assistant", requestEntity, JsonNode.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return response.getBody();
            }
        } catch (Exception e) {
            logger.warn("AI Service Bangla assistant endpoint unreachable ({}), using internal fallback", e.getMessage());
        }

        // The unavailable service cannot evaluate the active plan.
        return objectMapper.createObjectNode()
                .put("answer", english ? "The assistant is unavailable. See your care plan for details."
                        : "সহকারী এখন উত্তর দিতে পারছে না। পরিকল্পনার তথ্য কেয়ার প্ল্যান থেকে দেখুন।")
                .put("data_source", "Assistant unavailable")
                .put("safety_refusal", true);
    }
}
