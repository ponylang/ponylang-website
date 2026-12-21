actor Party
  let _env: Env
  var _guests: Array[String val] = _guests.create()
  var _expected: USize = 0
  var _responded: USize = 0

  new create(env: Env) =>
    _env = env

  be add_friend(name: String val) =>
    _expected = _expected + 1
    Friend(name).invite(this)

  be rsvp(name: String val, attending: Bool) =>
    _responded = _responded + 1
    if attending then
      _guests.push(name)
    end
    if _responded == _expected then
      _env.out.print("Party guest list:")
      for guest in _guests.values() do
        _env.out.print("  " + guest)
      end
    end

actor Friend
  let _name: String val

  new create(name: String val) =>
    _name = name

  be invite(party: Party) =>
    // friends with short names are too busy
    let attending = _name.size() > 3
    party.rsvp(_name, attending)

actor Main
  new create(env: Env) =>
    let party = Party(env)

    party.add_friend("Alice")
    party.add_friend("Bob")
    party.add_friend("Carol")
