function ChipsInput(containerId, initial = []) {
  const wrap = document.getElementById(containerId);
  let chips = [...initial];

  function removeChip(idx) { chips.splice(idx, 1); render(); }

  function render() {
    wrap.innerHTML = '';
    chips.forEach((c, i) => {
      const chip = document.createElement('span');
      chip.className = 'chip';
      const label = document.createTextNode(c);
      const btn = document.createElement('button');
      btn.textContent = '×';
      btn.setAttribute('type', 'button');
      btn.addEventListener('click', () => removeChip(i));
      chip.appendChild(label);
      chip.appendChild(btn);
      wrap.appendChild(chip);
    });
    const inp = document.createElement('input');
    inp.placeholder = '输入后按回车添加';
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter' && inp.value.trim()) {
        e.preventDefault();
        chips.push(inp.value.trim());
        render();
      } else if (e.key === 'Backspace' && !inp.value && chips.length) {
        chips.pop();
        render();
      }
    });
    wrap.appendChild(inp);
  }

  render();
  return { getValues: () => chips };
}
