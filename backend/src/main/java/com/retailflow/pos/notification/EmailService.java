package com.retailflow.pos.notification;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

/**
 * Outbound email, config-gated the same way as the mobile-money and fiscal
 * rails: off by default (the caller's link is just logged), and only actually
 * sends once {@code retailflow.mail.enabled=true} and an SMTP server is
 * configured. Sending never throws — a mail outage must not fail the action
 * that triggered it (e.g. inviting a teammate), so failures are caught and the
 * invite link stays valid regardless.
 */
@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final MailSettings settings;

    public EmailService(ObjectProvider<JavaMailSender> mailSenderProvider, MailSettings settings) {
        this.mailSenderProvider = mailSenderProvider;
        this.settings = settings;
    }

    public boolean isEnabled() {
        return settings.isEnabled() && mailSenderProvider.getIfAvailable() != null;
    }

    /** Builds the customer-facing accept link the invitee opens. */
    public String buildAcceptUrl(String token) {
        String base = settings.getAppBaseUrl();
        if (base.endsWith("/")) {
            base = base.substring(0, base.length() - 1);
        }
        return base + "/accept-invite?token=" + token;
    }

    /**
     * Email a teammate their invite. When mail is disabled this is a no-op that
     * logs the link (so a dev/owner can still copy it); the invite itself is
     * unaffected either way.
     */
    public void sendTeamInvite(String toEmail, String businessName, String inviterName, String roleLabel, String token) {
        String acceptUrl = buildAcceptUrl(token);
        if (!isEnabled()) {
            log.info("Email disabled — invite link for {}: {}", toEmail, acceptUrl);
            return;
        }
        try {
            JavaMailSender sender = mailSenderProvider.getObject();
            MimeMessage message = sender.createMimeMessage();
            // multipart=true is required to set both a plain-text and HTML body.
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setTo(toEmail);
            helper.setFrom(settings.getFrom());
            helper.setSubject("You're invited to join " + businessName + " on RetailFlow");
            helper.setText(plainBody(businessName, inviterName, roleLabel, acceptUrl),
                htmlBody(businessName, inviterName, roleLabel, acceptUrl));
            sender.send(message);
            log.info("Invite email sent to {}", toEmail);
        } catch (Exception e) {
            // Never fail the invite because email failed — the link is still valid.
            log.error("Failed to send invite email to {} (link still valid: {})", toEmail, acceptUrl, e);
        }
    }

    private String plainBody(String business, String inviter, String role, String url) {
        return inviter + " has invited you to join " + business + " on RetailFlow as "
            + article(role) + " " + role + ".\n\n"
            + "Accept your invitation and set your password:\n" + url + "\n\n"
            + "This link expires in 7 days.";
    }

    private String htmlBody(String business, String inviter, String role, String url) {
        return """
            <div style="font-family:system-ui,Segoe UI,Arial,sans-serif;max-width:480px;margin:auto;color:#1a1a1a">
              <h2 style="margin:0 0 8px">Join %s on RetailFlow</h2>
              <p style="color:#555;line-height:1.5">
                <strong>%s</strong> has invited you to join <strong>%s</strong> as %s <strong>%s</strong>.
              </p>
              <p style="margin:24px 0">
                <a href="%s" style="background:#0f766e;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block;font-weight:600">
                  Accept invitation
                </a>
              </p>
              <p style="color:#888;font-size:13px">Or paste this link into your browser:<br><a href="%s">%s</a></p>
              <p style="color:#aaa;font-size:12px">This link expires in 7 days.</p>
            </div>
            """.formatted(esc(business), esc(inviter), esc(business), article(role), esc(role), url, url, url);
    }

    private String article(String role) {
        if (role == null || role.isEmpty()) {
            return "a";
        }
        return "AEIOU".indexOf(Character.toUpperCase(role.charAt(0))) >= 0 ? "an" : "a";
    }

    private String esc(String s) {
        return s == null ? "" : s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }
}
