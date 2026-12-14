from typing import TypedDict

from langgraph.graph import END, START, StateGraph


class CreativeWorkflowState(TypedDict, total=False):
    workspace_id: str
    product_id: str
    research_summary: str
    opportunities: list[dict]
    selected_opportunity: dict
    brief_draft: dict
    compliance_flags: list[str]
    status: str


def research_synthesis_node(state: CreativeWorkflowState) -> CreativeWorkflowState:
    return {**state, "status": "research_synthesized"}


def opportunity_discovery_node(state: CreativeWorkflowState) -> CreativeWorkflowState:
    return {**state, "status": "opportunities_discovered"}


def brief_generation_node(state: CreativeWorkflowState) -> CreativeWorkflowState:
    return {**state, "status": "brief_drafted"}


def deterministic_validation_node(state: CreativeWorkflowState) -> CreativeWorkflowState:
    return {**state, "status": "validated"}


def build_creative_workflow():
    """Build the modular LangGraph workflow scaffold for Creative Intelligence Studio."""
    graph = StateGraph(CreativeWorkflowState)
    graph.add_node("research_synthesis", research_synthesis_node)
    graph.add_node("opportunity_discovery", opportunity_discovery_node)
    graph.add_node("brief_generation", brief_generation_node)
    graph.add_node("deterministic_validation", deterministic_validation_node)

    graph.add_edge(START, "research_synthesis")
    graph.add_edge("research_synthesis", "opportunity_discovery")
    graph.add_edge("opportunity_discovery", "brief_generation")
    graph.add_edge("brief_generation", "deterministic_validation")
    graph.add_edge("deterministic_validation", END)
    return graph.compile()
