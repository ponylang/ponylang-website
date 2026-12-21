---
hide:
  - toc
---

# Code Sharing Patterns

Pony is an object-oriented language. Data and behavior are co-located in classes and actors. However, Pony’s object-orientation is different than the object-orientation you might be used to. Pony favors composition over inheritance.

What does it mean to favor composition over inheritance? Well, for starters, Pony has no inheritance. When you favor composition over inheritance, you favor “has-a” relationships over “is-a” relationships.

“is-a” relationships are the common starting point for teaching object-orientation. If you are reading this after writing some Pony, you know that Pony makes expressing such relationships more difficult. We’ll leave the discussion of why to another time.

In this chapter, we are going to explore ways to “share” and “reuse” code in Pony. We are also going to look at patterns you can follow to implement reuse and code organization methods that you’ve used in other languages.

Some of those patterns are ones that you commonly see to allow code reuse via “is-a” relationships. Just because Pony favor composition, doesn’t mean that some of those inheritance tricks that you might know and love are unavailable to you. You will, however, need to keep an open mind and approach them a little differently than you are used to.

In this chapter we’ll cover…

## [Notifier](notifier.md)

A callback based approach that allows you to create mini-frameworks allowing for specialization of your code. The notifier pattern is used throughout the Pony standard library.

## [Inheritance](inheritance.md)

Pony doesn’t do inheritance, but with default implementations for traits and interfaces you can get pretty close.

## [Mixin](mixin.md)

The mixin pattern is like the inheritance pattern but “even more so”. If you are looking for a full-on Java-style “class A extends class B” type experience, then the mixin pattern is what you are looking for.

## [Embed and Delegate](embed-and-delegate.md)

When a mixin’s logic grows too large for trait default methods, move it into a dedicated class. The actor becomes a thin behavior-dispatching shell; the class holds all the state and logic. This is the pattern behind Pony’s I/O libraries.

## [Global Function](global-function.md)

Does your favorite language have bare functions of some sort? Do you wish Pony had bare functions or perhaps… global functions? If so, the global function pattern is for you.

## [Object Algebra](object-algebra.md)

Need to extend a system with both new data variants and new operations without modifying existing code? The object algebra pattern uses Pony’s interfaces with default implementations and structural typing to solve the Expression Problem.

## [Parser Combinators](parser-combinators.md)

Build parsers that read like grammars by using operator overloading to turn sequencing into `*` and choice into `/`. Small, composable parser objects snap together into complex recognizers.
