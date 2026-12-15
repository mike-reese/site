(() => {
  const scope = document.querySelector('#project-list')
  if (!scope) return
  const picker = scope.querySelector('select')
  const count = scope.querySelector('[role=status]')
  const items = [...scope.querySelectorAll('[data-tags]')]
  const choose = () => {
    let n = 0
    for (const item of items) {
      item.hidden = !!picker.value && !item.dataset.tags.split(' ').includes(picker.value)
      if (!item.hidden) n++
    }
    count.textContent = n === 1 ? '1 project' : n + ' projects'
  }
  picker.addEventListener('change', choose)
  scope.querySelector('.picker').hidden = false
  const open = () => {
    if (location.hash === '#project-list') scope.open = true
  }
  window.addEventListener('hashchange', open)
  document.querySelectorAll('a[href="#project-list"]').forEach(link => {
    link.addEventListener('click', () => {scope.open = true})
  })
  open()
  choose()
})()
