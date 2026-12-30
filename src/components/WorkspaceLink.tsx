import type { ComponentPropsWithoutRef, MouseEvent } from 'react'

type Props = ComponentPropsWithoutRef<'a'> & {
  href: string
  navigate: (path: string) => void
}

export function WorkspaceLink({ href, navigate, ...props }: Props) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
        (props.target && props.target !== '_self') || props.download !== undefined) return

    event.preventDefault()
    navigate(href)
  }

  return <a {...props} href={href} onClick={handleClick} />
}
