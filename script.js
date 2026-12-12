// Kit Negócio Organizado — Ascensão Empreendedora
// Comportamento da landing page de validação.

(function () {
  "use strict";

  // ---------------------------------------------------------------
  // CHECKOUT (placeholder)
  // Quando o produto for publicado na Hotmart, troque o href="#"
  // dos botões com data-checkout="hotmart-placeholder" no index.html
  // pelo link real de checkout. Enquanto o href for "#", o clique
  // NÃO simula compra: apenas avisa que o link ainda não está ativo.
  // ---------------------------------------------------------------
  var checkoutButtons = document.querySelectorAll('[data-checkout="hotmart-placeholder"]');
  var statusBoxes = document.querySelectorAll("[data-checkout-status]");

  function showCheckoutNotice() {
    statusBoxes.forEach(function (box) {
      box.textContent = "As vendas ainda não abriram nesta página de validação. O botão de compra será ativado com o link oficial de pagamento.";
      box.hidden = false;
    });
  }

  checkoutButtons.forEach(function (button) {
    button.addEventListener("click", function (event) {
      var href = button.getAttribute("href");
      // Só intercepta enquanto for placeholder; com link real, navega normalmente.
      if (!href || href === "#") {
        event.preventDefault();
        showCheckoutNotice();
      }
    });
  });

  // FAQ: abrir uma pergunta fecha as outras (leitura mais limpa no celular).
  var faqItems = document.querySelectorAll(".faq details");
  faqItems.forEach(function (item) {
    item.addEventListener("toggle", function () {
      if (!item.open) return;
      faqItems.forEach(function (other) {
        if (other !== item) other.open = false;
      });
    });
  });
})();
