from .bar import generate as generate_bar
from .line import generate as generate_line
from .pie import generate as generate_pie

GENERATORS = {
    "bar": generate_bar,
    "line": generate_line,
    "pie": generate_pie,
}