import { downloads } from '../catalog'

export function getStaticPaths() {
  return downloads.map(({id, body}) => ({
    params: {path: id.slice(1, -1)}, props: {body},
  }))
}

export const GET = ({props}) => new Response(props.body + '\n')
