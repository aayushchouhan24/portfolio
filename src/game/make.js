/** A piece of the page: what it is, its class or '', and what is in it. */
export const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e }
