/* ==========================================================================
   EMAILJS KEYS: EDIT ONLY THIS BLOCK
   --------------------------------------------------------------------------
   publicKey  -> EmailJS Dashboard > Account > General > Public Key
   serviceId  -> EmailJS Dashboard > Email Services > your service > Service ID
   templateId -> EmailJS Dashboard > Email Templates > your template > Template ID

   Both forms (Article Submission + Contact) use the SAME service and template.
   ========================================================================== */
const EMAILJS_CONFIG = {
  publicKey: "dKjsU02qSR17WwqE7",
  serviceId: "service_fzj8k2v",
  templateId: "template_fof1o2e",
};

// Maximum attachment size in MB. Free EmailJS plans allow about 2MB total,
// so raise this only if your plan allows larger attachments.
// (If you change it, also update the "Max 2MB" badge text in index.html.)
const MAX_FILE_MB = 2;
/* ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  // Elements
  const header = document.querySelector(".site-header");
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".site-nav");
  const year = document.querySelector("#year");
  const backToTopBtn = document.querySelector("#back-to-top");

  // Contact Form
  const contactForm = document.querySelector("#contact-form");
  const contactStatus = document.querySelector("#form-status");

  // Article Submission Form
  const submissionForm = document.querySelector("#article-submission-form");
  const submissionStatus = document.querySelector("#submission-status");
  const summaryInput = document.querySelector("#sub-summary");
  const wordCountBadge = document.querySelector("#word-count-badge");
  const dropzone = document.querySelector("#upload-dropzone");
  const fileInput = document.querySelector("#article-attachment");
  const filePreview = document.querySelector("#file-preview");
  const fileNameEl = document.querySelector("#file-name");
  const fileSizeEl = document.querySelector("#file-size");
  const removeFileBtn = document.querySelector("#btn-remove-file");
  const submitArticleBtn = document.querySelector("#btn-submit-article");
  const subRefIdInput = document.querySelector("#sub-ref-id");
  const subDateInput = document.querySelector("#sub-date");

  let attachedFile = null;

  // ==========================================================================
  // EmailJS initialisation
  // ==========================================================================
  if (typeof emailjs !== "undefined") {
    emailjs.init({ publicKey: EMAILJS_CONFIG.publicKey });
  } else {
    console.warn("EmailJS SDK not found. Check that the email.min.js script tag loads before script.js.");
  }

  // Sets the value of a hidden field inside a form (fields exist in index.html)
  function setField(form, name, value) {
    const input = form.querySelector(`input[type="hidden"][name="${name}"]`);
    if (input) input.value = value;
  }

  // Footer year
  if (year) year.textContent = new Date().getFullYear();

  // Mobile navigation
  toggle?.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });

  nav?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("is-open");
      toggle?.setAttribute("aria-expanded", "false");
    });
  });

  // Reveal-on-scroll animations
  const revealElements = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
    );
    revealElements.forEach((el) => revealObserver.observe(el));
  } else {
    revealElements.forEach((el) => el.classList.add("is-visible"));
  }

  // Header shadow + back-to-top button
  window.addEventListener(
    "scroll",
    () => {
      const y = window.scrollY;
      if (header) header.style.boxShadow = y > 12 ? "0 10px 30px rgba(0,0,0,0.22)" : "none";
      if (backToTopBtn) backToTopBtn.classList.toggle("is-shown", y > 320);
    },
    { passive: true }
  );

  backToTopBtn?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // ==========================================================================
  // CONTACT FORM  ->  EmailJS
  // ==========================================================================
  contactForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    contactStatus.className = "form-status";
    contactStatus.textContent = "";

    if (!contactForm.checkValidity()) {
      contactStatus.classList.add("is-error");
      contactStatus.textContent = "Please complete all required fields marked with an asterisk (*).";
      contactForm.reportValidity();
      return;
    }

    if (typeof emailjs === "undefined") {
      contactStatus.classList.add("is-error");
      contactStatus.textContent = "Email service unavailable. Please check your connection and reload the page.";
      return;
    }

    const fd = new FormData(contactForm);
    const name = fd.get("name");
    const inquiryType = fd.get("inquiryType");
    const subject = fd.get("subject");

    // Shared template fields
    setField(contactForm, "form_type", "Contact Form");
    setField(contactForm, "from_name", name);
    setField(contactForm, "reply_to", fd.get("email"));
    setField(contactForm, "email_subject", `${inquiryType}: ${subject}`);
    setField(
      contactForm,
      "details",
      [
        `Inquiry type: ${inquiryType}`,
        `Name: ${name}`,
        `Institution: ${fd.get("institution")}`,
        `Email: ${fd.get("email")}`,
        `Phone: ${fd.get("phone") || "Not provided"}`,
        `Subject: ${subject}`,
        ``,
        `Message:`,
        `${fd.get("message")}`,
      ].join("\n")
    );

    const submitBtn = contactForm.querySelector('button[type="submit"]');
    const originalText = submitBtn ? submitBtn.innerHTML : "Send message";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.style.opacity = "0.75";
    }

    emailjs
      .sendForm(EMAILJS_CONFIG.serviceId, EMAILJS_CONFIG.templateId, contactForm)
      .then(() => {
        contactStatus.classList.add("is-success");
        contactStatus.innerHTML = `✓ <strong>Inquiry sent successfully!</strong><br />Thank you, ${escapeHtml(name)}. Your message regarding <em>"${escapeHtml(inquiryType)}: ${escapeHtml(subject)}"</em> has been received by the Axis Cooperation Secretariat. We will get back to you shortly.`;
        contactForm.reset();
      })
      .catch((error) => {
        console.error("EmailJS contact form error:", error);
        contactStatus.classList.add("is-error");
        contactStatus.textContent =
          "Could not send your inquiry. Please try again or contact the secretariat directly.";
      })
      .finally(() => {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.style.opacity = "1";
          submitBtn.innerHTML = originalText;
        }
      });
  });

  // Escape user text before inserting into innerHTML
  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[c]));
  }

  // ==========================================================================
  // FILE UPLOAD HELPERS
  // ==========================================================================
  function formatBytes(bytes, decimals = 1) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(decimals)) + " " + sizes[i];
  }

  function handleFile(file) {
    if (!file) return;

    const maxSizeBytes = MAX_FILE_MB * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      alert(`File is too large. The maximum permitted attachment size is ${MAX_FILE_MB}MB.`);
      resetAttachment();
      return;
    }

    const validExtensions = [".pdf", ".doc", ".docx", ".png", ".jpg", ".jpeg"];
    const lowerName = file.name.toLowerCase();
    if (!validExtensions.some((ext) => lowerName.endsWith(ext))) {
      alert("Unsupported file format. Please upload a PDF, Word document (.docx, .doc), or image (.png, .jpg).");
      resetAttachment();
      return;
    }

    attachedFile = file;

    // Keep fileInput.files in sync for drag-and-drop so EmailJS includes the attachment
    if (fileInput && (!fileInput.files || fileInput.files[0] !== file)) {
      try {
        const dt = new DataTransfer();
        dt.items.add(file);
        fileInput.files = dt.files;
      } catch (err) {
        // Some browsers restrict this; click-to-select still works
      }
    }

    fileNameEl.textContent = file.name;
    fileSizeEl.textContent = formatBytes(file.size);
    filePreview.classList.add("is-active");
  }

  function resetAttachment() {
    attachedFile = null;
    if (fileInput) fileInput.value = "";
    if (filePreview) filePreview.classList.remove("is-active");
  }

  dropzone?.addEventListener("click", () => fileInput?.click());

  dropzone?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInput?.click();
    }
  });

  fileInput?.addEventListener("change", (e) => {
    if (e.target.files && e.target.files[0]) handleFile(e.target.files[0]);
  });

  ["dragenter", "dragover"].forEach((evt) => {
    dropzone?.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.add("is-dragover");
    });
  });

  ["dragleave", "drop"].forEach((evt) => {
    dropzone?.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.remove("is-dragover");
    });
  });

  dropzone?.addEventListener("drop", (e) => {
    const dt = e.dataTransfer;
    if (dt && dt.files && dt.files[0]) handleFile(dt.files[0]);
  });

  removeFileBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    resetAttachment();
  });

  // Summary word counter
  summaryInput?.addEventListener("input", () => {
    const text = summaryInput.value.trim();
    const count = text ? text.split(/\s+/).filter(Boolean).length : 0;
    if (wordCountBadge) {
      wordCountBadge.textContent = `${count} words (300–500 recommended)`;
      if (count >= 300 && count <= 500) {
        wordCountBadge.style.color = "#15803d";
        wordCountBadge.style.fontWeight = "600";
      } else if (count > 500) {
        wordCountBadge.style.color = "#b45309";
      } else {
        wordCountBadge.style.color = "var(--muted)";
        wordCountBadge.style.fontWeight = "500";
      }
    }
  });

  // ==========================================================================
  // ARTICLE SUBMISSION FORM  ->  EmailJS
  // ==========================================================================
  submissionForm?.addEventListener("submit", (e) => {
    e.preventDefault();

    submissionStatus.className = "submission-status";
    submissionStatus.textContent = "";

    if (!submissionForm.checkValidity()) {
      submissionStatus.classList.add("is-error");
      submissionStatus.textContent = "Please fill in all required fields marked with an asterisk (*).";
      submissionForm.reportValidity();
      return;
    }

    if (!attachedFile) {
      submissionStatus.classList.add("is-error");
      submissionStatus.textContent =
        "Please upload your project attachment (PDF, Word document, or image) before submitting.";
      dropzone.scrollIntoView({ behavior: "smooth", block: "center" });
      dropzone.focus();
      return;
    }

    if (typeof emailjs === "undefined") {
      submissionStatus.classList.add("is-error");
      submissionStatus.innerHTML =
        "✕ <strong>Submission service unavailable</strong><br />Could not connect to the EmailJS service. Please make sure you are online and reload the page.";
      return;
    }

    // Button loading state
    const originalBtnText = submitArticleBtn.innerHTML;
    submitArticleBtn.disabled = true;
    submitArticleBtn.style.opacity = "0.75";
    submitArticleBtn.innerHTML = `
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="animation: spin 1s linear infinite;"><line x1="12" y1="2" x2="12" y2="6"></line><line x1="12" y1="18" x2="12" y2="22"></line><line x1="4.93" y1="4.93" x2="7.76" y2="7.76"></line><line x1="16.24" y1="16.24" x2="19.07" y2="19.07"></line><line x1="2" y1="12" x2="6" y2="12"></line><line x1="18" y1="12" x2="22" y2="12"></line><line x1="4.93" y1="19.07" x2="7.76" y2="16.24"></line><line x1="16.24" y1="7.76" x2="19.07" y2="4.93"></line></svg>
      Submitting article and attachment...
    `;

    // Reference ID + date
    const refId = "AXIS-" + Math.floor(100000 + Math.random() * 900000);
    setField(submissionForm, "reference_id", refId);
    setField(submissionForm, "submission_date", new Date().toLocaleString());

    // Shared template fields
    const fd = new FormData(submissionForm);
    setField(submissionForm, "form_type", "Article Submission");
    setField(submissionForm, "from_name", fd.get("studentName"));
    setField(submissionForm, "reply_to", fd.get("contactEmail"));
    setField(submissionForm, "email_subject", `Article: ${fd.get("articleTitle")}`);
    setField(
      submissionForm,
      "details",
      [
        `Reference ID: ${refId}`,
        `Student author(s): ${fd.get("studentName")}`,
        `Class: ${fd.get("classLevel")}`,
        `School: ${fd.get("schoolName")}`,
        `Teacher: ${fd.get("teacherName")}`,
        `Email: ${fd.get("contactEmail")}`,
        `Phone: ${fd.get("contactPhone")}`,
        `Title: ${fd.get("articleTitle")}`,
        `Category: ${fd.get("category")}`,
        ``,
        `Summary:`,
        `${fd.get("summary")}`,
      ].join("\n")
    );

    const sentFileName = attachedFile.name;

    emailjs
      .sendForm(EMAILJS_CONFIG.serviceId, EMAILJS_CONFIG.templateId, submissionForm)
      .then(() => {
        submissionStatus.classList.add("is-success");
        submissionStatus.innerHTML = `
          ✓ <strong>Submission Successful!</strong><br />
          Thank you. Your article and attachment (<em>${escapeHtml(sentFileName)}</em>) have been sent to the Sunrise Innovation Magazine Editorial Secretariat.<br />
          <strong>Tracking Reference ID: ${refId}</strong>. We will review your entry and contact your guiding teacher shortly.
        `;
        submissionForm.reset();
        resetAttachment();
        if (wordCountBadge) {
          wordCountBadge.textContent = "0 words (300–500 recommended)";
          wordCountBadge.style.color = "var(--muted)";
        }
      })
      .catch((error) => {
        console.error("EmailJS submission error:", error);
        submissionStatus.classList.add("is-error");

        const errorDetail =
          error?.text ||
          error?.message ||
          (typeof error === "string" ? error : "An error occurred during transmission.");

        submissionStatus.innerHTML = `
          ✕ <strong>Submission could not be completed</strong><br />
          ${escapeHtml(errorDetail)}
          <div style="margin-top: 6px; font-size: 0.82rem; font-weight: normal; opacity: 0.85;">
            Tracking Reference: ${refId}
          </div>
        `;
      })
      .finally(() => {
        submitArticleBtn.disabled = false;
        submitArticleBtn.style.opacity = "1";
        submitArticleBtn.innerHTML = originalBtnText;
        submissionStatus.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
  });
});
