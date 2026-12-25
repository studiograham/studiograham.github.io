// Shows published comments under a post and sends new ones to the comment server.
(() => {
  const box = document.getElementById("comments");
  const { server, post } = box.dataset;
  const part = (name) => box.querySelector(`[data-${name}]`);
  const [status, list, form, result] = ["status", "list", "form", "result"].map(part);
  const address = server.replace(/\/$/, "") + "/comments";

  // Text goes in as plain text only, so a comment can never add code to the page.
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  function show(comment) {
    const item = make("li", "comment");
    const head = make("p", "comment-head");
    const when = new Date(comment.created);
    const time = make("time", "mono", when.toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" }));
    time.dateTime = when.toISOString();
    head.append(make("strong", "", comment.name), " ", time);
    item.append(head, make("p", "comment-body", comment.body));
    if (comment.reply) {
      const reply = make("div", "comment-reply");
      reply.append(make("p", "callout-label", "Luke replied"), make("p", "comment-body", comment.reply));
      item.append(reply);
    }
    return item;
  }

  async function load() {
    try {
      const res = await fetch(`${address}?post=${encodeURIComponent(post)}`);
      if (!res.ok) throw new Error();
      const { comments } = await res.json();
      list.replaceChildren(...comments.map(show));
      list.hidden = !comments.length;
      status.hidden = comments.length > 0;
      status.textContent = "No comments yet. You could be the first.";
      form.hidden = false;
    } catch {
      status.textContent = "Comments aren't loading right now. Please try again later.";
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button");
    const { name, body, website } = Object.fromEntries(new FormData(form));
    button.disabled = true;
    result.classList.remove("is-error");
    result.textContent = "Sending…";
    try {
      const res = await fetch(address, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ post, name, body, website }),
      });
      const data = await res.json();
      if (!res.ok) throw Object.assign(new Error(data.error), { fromServer: true });
      form.reset();
      result.textContent = "Thanks! Your comment will appear once Luke has read it.";
    } catch (e) {
      result.classList.add("is-error");
      result.textContent = e.fromServer ? e.message : "That didn't send. Your comment is still here, so please try again.";
    } finally {
      button.disabled = false;
    }
  });

  load();
})();
