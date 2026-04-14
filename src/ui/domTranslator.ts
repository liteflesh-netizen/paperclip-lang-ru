/**
 * DOM-based text translation engine.
 *
 * Walks text nodes and replaces exact-match English strings with their
 * translated equivalents. Uses requestAnimationFrame to avoid conflicts
 * with React's render cycle.
 */

let rafId: number | null = null;
let pendingNodes: Set<Node> = new Set();

function doTranslate() {
  rafId = null;

  // Process all pending nodes
  for (const node of pendingNodes) {
    translateNodeInternal(node);
  }
  pendingNodes.clear();
}

function scheduleTranslation(node: Node) {
  pendingNodes.add(node);

  if (rafId === null) {
    rafId = requestAnimationFrame(doTranslate);
  }
}

function translateNodeInternal(node: Node): void {
  // Skip if node is no longer in the DOM
  if (!document.contains(node)) {
    return;
  }

  if (node.nodeType === Node.TEXT_NODE) {
    const parent = node.parentNode;
    if (!parent || parent.nodeType !== Node.ELEMENT_NODE) return;

    const el = parent as Element;

    const original = node.textContent?.trim();
    if (original && dict[original] !== undefined && node.textContent) {
      // Always try to translate text nodes — React may have re-rendered with English text
      // Modify in-place so React fiber stays valid
      node.textContent = node.textContent.replace(original, dict[original]);
    }
  } else if (node.nodeType === Node.ELEMENT_NODE) {
    const el = node as Element;

    // Skip container elements that have no text to translate
    if (el.hasAttribute("_pcTranslated")) return;

    // Translate attributes
    const attrNames = [
      "aria-label",
      "aria-placeholder",
      "title",
      "data-tooltip",
      "data-placeholder",
      "placeholder",
      "alt",
    ];
    for (const attrName of attrNames) {
      const attr = el.getAttribute(attrName);
      if (attr && dict[attr] !== undefined) {
        el.setAttribute(attrName, dict[attr]);
      }
    }

    // Translate text content of the element (in-place, don't destroy/recreate nodes)
    if (el.childNodes.length === 1 && el.childNodes[0].nodeType === Node.TEXT_NODE) {
      const textNode = el.childNodes[0] as Text;
      const original = textNode.textContent?.trim();
      if (original && dict[original] !== undefined && textNode.textContent) {
        textNode.textContent = textNode.textContent.replace(original, dict[original]);
        el.setAttribute("_pcTranslated", "1");
      }
    } else {
      // Translate each child recursively
      Array.from(el.childNodes).forEach((child) => translateNodeInternal(child));
      // Mark container as processed to avoid re-traversing children
      el.setAttribute("_pcTranslated", "1");
    }
  }
}

// Module-level dict reference
let dict: Record<string, string> = {};

/**
 * Starts the translation engine. Translates the current DOM immediately, then
 * watches for new nodes via MutationObserver.
 *
 * @returns A cleanup function that disconnects the observer.
 */
export function startTranslation(
  translationDict: Record<string, string>
): () => void {
  dict = translationDict;

  // Translate existing DOM
  scheduleTranslation(document.body);

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === "childList") {
        for (const node of Array.from(mutation.addedNodes)) {
          scheduleTranslation(node);
        }
      }
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  return () => {
    observer.disconnect();
    pendingNodes.clear();
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };
}
