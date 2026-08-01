import selectionPresenter from './selectionPresenter'
import shopPresenter from './shopPresenter'
import structuredRulePresenters from './structuredRulePresenters'
import activityPresenter from './activityPresenter'
import domainPresenter from './domainPresenter'

const PRESENTERS = [
  shopPresenter,
  ...structuredRulePresenters,
  selectionPresenter,
  activityPresenter,
  domainPresenter,
]

export const findConfigAuditPresenter = (change) => (
  PRESENTERS.find((presenter) => presenter.matches(change)) || null
)
