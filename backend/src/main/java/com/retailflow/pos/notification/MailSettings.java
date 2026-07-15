package com.retailflow.pos.notification;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/**
 * App-level email settings. {@code enabled} is the master switch: off by
 * default, so invites work with no mail server (the accept link is logged and
 * returned instead of sent). Turn it on and fill the {@code spring.mail.*} SMTP
 * block to actually deliver.
 */
@Getter
@Setter
@Configuration
@ConfigurationProperties(prefix = "retailflow.mail")
public class MailSettings {

    private boolean enabled = false;

    /** Envelope From, e.g. "RetailFlow &lt;no-reply@yourshop.co.ke&gt;". */
    private String from = "RetailFlow <no-reply@retailflow.example>";

    /** Frontend origin used to build the accept-invite link in emails. */
    private String appBaseUrl = "http://localhost:3000";
}
