
package com.klu.ps042.loadbalancer;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import org.springframework.web.client.RestTemplate;

import java.net.URI;
import java.util.Enumeration;

@RestController
@RequestMapping("/campaigns")
public class LoadBalancerController {

    private final RestTemplate restTemplate;

    public LoadBalancerController(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    @RequestMapping(value = {"", "/", "/**"})
    public ResponseEntity<byte[]> balance(
            HttpServletRequest request) {

        try {

            String path = request.getRequestURI();
            String query = request.getQueryString();

            // Campaign Service registered in Eureka
            String url = "http://CAMPAIGN-SERVICE" + path;

            if (query != null) {
                url += "?" + query;
            }

            // Forward request headers
            HttpHeaders headers = new HttpHeaders();

            Enumeration<String> headerNames =
                    request.getHeaderNames();

            while (headerNames != null &&
                    headerNames.hasMoreElements()) {

                String name = headerNames.nextElement();

                if (!name.equalsIgnoreCase("host")
                        && !name.equalsIgnoreCase("content-length")
                        && !name.equalsIgnoreCase("connection")) {

                    Enumeration<String> values =
                            request.getHeaders(name);

                    while (values.hasMoreElements()) {
                        headers.add(name, values.nextElement());
                    }
                }
            }

            // Forward request body
            byte[] body = request.getInputStream().readAllBytes();

            HttpMethod method =
                    HttpMethod.valueOf(request.getMethod());

            HttpEntity<byte[]> entity =
                    new HttpEntity<>(body, headers);

            // Load balancer selects a Campaign Service instance
            ResponseEntity<byte[]> response =
                    restTemplate.exchange(
                            URI.create(url),
                            method,
                            entity,
                            byte[].class
                    );

            // Forward response headers
            HttpHeaders responseHeaders = new HttpHeaders();

            response.getHeaders().forEach((name, values) -> {

                if (!name.equalsIgnoreCase("transfer-encoding")
                        && !name.equalsIgnoreCase("connection")) {

                    responseHeaders.put(name, values);
                }
            });

            return new ResponseEntity<>(
                    response.getBody(),
                    responseHeaders,
                    response.getStatusCode()
            );

        } catch (Exception e) {

            return ResponseEntity.internalServerError()
                    .body(
                            ("Load Balancing Error: "
                                    + e.getMessage()).getBytes()
                    );
        }
    }
}
