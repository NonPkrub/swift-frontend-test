import Header from '#/components/features/header'
import { FlagEditor } from './components/flag-editor'

function YourCode() {
  return (
    <section>
      <Header
        title="Feature Flag Editor"
        subTitle="Set a flag's variations, targeting rules and default, and see its JSON as you type."
      />
      <FlagEditor />
    </section>
  )
}

export default YourCode
