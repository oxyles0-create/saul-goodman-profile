document.documentElement.classList.remove("no-js");

const menuButton = document.querySelector(".menu-button");
const navigation = document.querySelector("#navigation");
const mobileWidth = window.matchMedia("(max-width: 760px)");

function setMenu(open) {
  menuButton.setAttribute("aria-expanded", String(open));
}

menuButton.addEventListener("click", () => {
  setMenu(menuButton.getAttribute("aria-expanded") !== "true");
});
navigation.addEventListener("click", event => {
  if (event.target.closest("a")) setMenu(false);
});
document.addEventListener("pointerdown", event => {
  if (!event.target.closest(".header__inner")) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menuButton.focus();
  }
});
mobileWidth.addEventListener("change", () => setMenu(false));

const viewer = document.querySelector("#viewer");
const cards = [...document.querySelectorAll(".gallery__item")];
const viewerImage = document.querySelector("#viewer-image");
const viewerCaption = document.querySelector("#viewer-caption");
const viewerCount = document.querySelector("#viewer-count");
const closeViewer = document.querySelector(".viewer__close");
let currentFrame = 0;
let galleryTrigger;

function showFrame(index) {
  currentFrame = (index + cards.length) % cards.length;
  const card = cards[currentFrame];
  viewerImage.src = card.href;
  viewerImage.alt = card.querySelector("img").alt;
  viewerCaption.textContent = card.dataset.caption;
  viewerCount.textContent = `${currentFrame + 1} из ${cards.length}`;
}

if (typeof viewer.showModal === "function") {
  cards.forEach((card, index) => {
    card.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      galleryTrigger = card;
      showFrame(index);
      viewer.showModal();
      closeViewer.focus();
    });
  });
  viewer.querySelector(".viewer__prev").addEventListener("click", () => showFrame(currentFrame - 1));
  viewer.querySelector(".viewer__next").addEventListener("click", () => showFrame(currentFrame + 1));
  closeViewer.addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") showFrame(currentFrame - 1);
    if (event.key === "ArrowRight") showFrame(currentFrame + 1);
  });
  viewer.addEventListener("close", () => galleryTrigger?.focus());
}

const form = document.querySelector("#feedback-form");
const submitButton = form.querySelector('button[type="submit"]');
const formStatus = document.querySelector("#feedback-status");
const messageField = form.elements.message;
const nameField = form.elements.name;
submitButton.disabled = false;

function setFormStatus(message, state) {
  formStatus.textContent = message;
  formStatus.dataset.state = state;
}

nameField.addEventListener("input", () => nameField.setCustomValidity(""));
messageField.addEventListener("input", () => messageField.setCustomValidity(""));

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (submitButton.disabled) return;
  nameField.setCustomValidity(nameField.value.trim() ? "" : "Введите имя.");
  messageField.setCustomValidity(messageField.value.trim().length >= 10 ? "" : "Введите минимум 10 символов.");
  if (!form.reportValidity()) return;

  const submission = new FormData(form);
  submission.set("name", nameField.value.trim());
  submission.set("message", messageField.value.trim());
  submitButton.disabled = true;
  setFormStatus("Отправляем сообщение…", "pending");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: submission,
      signal: controller.signal,
    });
    const result = await response.json().catch(() => null);
    if (response.ok && result?.ok === true) {
      form.reset();
      setFormStatus("Спасибо! Сообщение отправлено.", "success");
    } else if (response.status === 429) {
      setFormStatus("Слишком много обращений. Повторите попытку позже.", "error");
    } else if ([400, 422].includes(response.status)) {
      setFormStatus("Сервис отклонил сообщение. Проверьте поля и попробуйте ещё раз.", "error");
    } else {
      setFormStatus("Сервис не подтвердил отправку. Попробуйте позже.", "error");
    }
  } catch {
    setFormStatus("Не удалось получить ответ сервиса. Проверьте подключение и попробуйте ещё раз.", "error");
  } finally {
    clearTimeout(timeout);
    submitButton.disabled = false;
  }
});
