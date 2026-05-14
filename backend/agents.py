from typing import Annotated, TypedDict, List
from langgraph.graph import StateGraph, END
from langchain_core.messages import BaseMessage, HumanMessage, AIMessage
import os
from groq import Groq

# Phase 8: Multi-Agent System Definition
class AgentState(TypedDict):
    messages: Annotated[List[BaseMessage], "The messages in the conversation"]
    context: str
    agent_type: str  # summarizer, quiz_gen, explainer, researcher
    approved: bool   # Golden Feature: Human-in-the-loop

class MultiAgentSystem:
    def __init__(self):
        self.client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        self._build_graph()

    def _summarizer_node(self, state: AgentState):
        context = state['context']
        prompt = (
            "You are a Summarizer Agent. Create concise, high-density notes from the following text. "
            "Focus on key definitions and core concepts.\n\n"
            f"Context: {context}"
        )
        response = self.client.chat.completions.create(
            model="llama-3.3-70b-specdec",
            messages=[{"role": "user", "content": prompt}]
        )
        return {"messages": [AIMessage(content=response.choices[0].message.content)]}

    def _quiz_generator_node(self, state: AgentState):
        # Phase 8: Multi-Agent + Golden Feature
        context = state['context']
        prompt = (
            "You are a Quiz Generator Agent. Create 3 Multiple Choice Questions based ONLY on this context. "
            "Format: Question, A/B/C/D, and the correct answer.\n\n"
            f"Context: {context}"
        )
        response = self.client.chat.completions.create(
            model="llama-3.3-70b-specdec",
            messages=[{"role": "user", "content": prompt}]
        )
        return {"messages": [AIMessage(content=response.choices[0].message.content)]}

    def _citation_node(self, state: AgentState):
        # Phase 8: Citation Agent
        context = state['context']
        return {"messages": [AIMessage(content=f"Sources: [Chunk excerpt: {context[:100]}...]")]}

    def _build_graph(self):
        workflow = StateGraph(AgentState)
        
        # Add all nodes from the roadmap (Phase 8)
        workflow.add_node("summarizer", self._summarizer_node)
        workflow.add_node("quiz_gen", self._quiz_generator_node)
        workflow.add_node("citation", self._citation_node)
        
        # Router logic: Choose entry point based on state
        def router(state: AgentState):
            if state.get("agent_type") == "quiz_gen":
                return "quiz_gen"
            return "summarizer"

        workflow.set_conditional_entry_point(
            router,
            {
                "summarizer": "summarizer",
                "quiz_gen": "quiz_gen"
            }
        )
        
        # All agents flow into Citations for verification
        workflow.add_edge("summarizer", "citation")
        workflow.add_edge("quiz_gen", "citation")
        workflow.add_edge("citation", END)
        
        self.graph = workflow.compile()
